# EventHub Architecture

The browser loads a React SPA from Render and sends JSON requests to the Express API. The API validates inputs, enforces access rules, and reads and writes Neon PostgreSQL through Prisma. Frontend route guards improve navigation. The API makes authorization decisions independently of the client.

| Layer | Responsibility |
| --- | --- |
| Routes | Register HTTP methods and URLs and apply authentication, role checks, and JSON parsing. |
| Controllers | Parse request data with Zod, call a service, and send the HTTP status and response. Domain errors use a shared JSON error handler. |
| Services | Apply business rules and depend on repository interfaces. Event and booking services receive a `Clock`. |
| Repositories | Implement persistence, map PostgreSQL constraint errors, and keep concurrent state changes inside transactions. |
| Composition | `createApp` assembles middleware and features. The separate server entrypoint validates environment settings, binds the listener, and shuts down HTTP and Prisma on termination signals. |

[Application wiring](../server/src/app.ts) · [Server entrypoint](../server/src/server.ts)

## Time and Money

The system clock supplies production time and tests can inject a fixed or adjustable clock. Each operation uses one sampled time for the relevant comparisons and recorded timestamps. An event starts at the boundary `starts_at <= now`. Listing, booking, and cancellation tests can exercise that boundary without sleeping. [Clock](../server/src/common/clock/clock.ts) · [Listing tests](../server/src/modules/events/list.test.ts) · [Cancellation tests](../server/src/modules/bookings/cancel.test.ts)

PostgreSQL provides constraints, row locking, and transactions in the same database that tracks inventory. Uniqueness protects emails and event codes, foreign keys protect referenced events, and check constraints cover nonnegative prices and seats and positive ticket quantities. Event prices and booking totals use integer cents for exact arithmetic. The repository checks the supported integer range before storing totals and snapshots the price used for each booking. [Migrations](../server/prisma/migrations) · [Database constraint tests](../server/src/schema.test.ts)

## Booking and Cancellation

### Preventing overselling

The booking transaction begins with a conditional update. In simplified SQL:

```sql
UPDATE events
SET seats_available = seats_available - :tickets
WHERE id = :event_id
  AND seats_available >= :tickets
  AND starts_at > :now
RETURNING price_cents;
```

PostgreSQL serializes conflicting updates to the event row and rechecks the predicate against the updated row at Read Committed isolation. A successful update returns the price on the row that was reserved. The transaction inserts the confirmed booking with the ticket count and total calculated from that price. If the insert fails, the seat decrement rolls back. If zero rows were updated, a read distinguishes a missing event, an event that has started, and insufficient seats. That diagnostic read occurs only on the failure path.

The integration test sends 20 simultaneous one-ticket requests for an event with 10 seats. It asserts 10 successes, 10 rejections, zero remaining seats, and 10 booking rows. [Booking repository](../server/src/modules/bookings/booking-repository.ts) · [book-concurrency.test.ts](../server/src/modules/bookings/book-concurrency.test.ts)

### Preventing double cancellation

Cancellation updates the booking where its ID, authenticated owner, and `CONFIRMED` status match. The update takes a row lock and sets `CANCELLED` and `cancelled_at`. The same transaction adds the returned tickets to the event with a start-time predicate and an integer overflow guard. A failed seat update rolls back the status change. A concurrent cancellation can no longer match the confirmed status after the first one commits, so it cannot increment seats again. In the regression test, five simultaneous cancellations yield one success and four conflicts, with seats returned once. [cancel-concurrency.test.ts](../server/src/modules/bookings/cancel-concurrency.test.ts)

## Operational Baseline

The API uses signed, expiring JWTs, bcrypt-hashed passwords, a CORS allowlist, Helmet, and in-memory auth and global rate limiting. Render trusts one proxy hop for logging and IP quotas. Structured logs carry a request ID and omit request credentials. Liveness is independent of the database, and readiness runs `SELECT 1`. Each API container applies committed Prisma migrations before starting. [API wiring](../server/src/app.ts) · [Logging](../server/src/common/middleware/request-logger.ts) · [Docker entrypoint](../server/docker-entrypoint.sh)

## Scaling Story

The current deployment is a single Render API service with one PostgreSQL primary. The concurrency tests validate correctness for specific races and do not establish throughput or production capacity. Hot events can contend on one row. Search uses case-insensitive substring filters with offset pagination. Rate-limit counters are local to each process and reset on restart. The following changes would depend on measured load.

| Concern | Next step |
| --- | --- |
| API replicas | Run stateless API replicas behind a load balancer. Share signing configuration and verify the proxy trust boundary across all ingress paths. Separate the migration step from replica startup when coordinating rollouts. |
| Read replicas for search | Route discovery queries to replicas when read load warrants it. Accept bounded staleness for search and keep all inventory writes and authoritative booking checks on the primary. |
| Redis | Cache upcoming event lists briefly by normalized filter and page. Invalidate or expire entries after inventory or event changes. Use a shared Redis rate-limit store before adding API replicas. |
| Notifications | Commit an outbox record with the booking and deliver email or notification work through a queue. Retry with deduplication in workers outside the request path. |
| High-demand drops | Admit users through a virtual waiting room to bound concurrent requests for one event. Keep the database reservation predicate as the inventory authority. |
| Retry safety | Add idempotency keys scoped to the user and operation. Persist the request fingerprint and original result with the booking so retries after timeouts can return that result. |
| Connection pooling | Budget connections across replicas and workers. Consider Neon pooling for runtime queries and a direct connection for migrations as deployment load grows. |
| Observability | Track request IDs, latency, error rates, booking outcomes, lock waits, and database connection use. Add tracing and a repeatable load test before setting scaling targets. |
