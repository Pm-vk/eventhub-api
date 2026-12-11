import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import process from 'node:process';
import { Pool, type PoolClient } from 'pg';
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  expect,
  test,
} from 'vitest';

const connectionString = process.env.TEST_DATABASE_URL;
if (!connectionString) {
  throw new Error(
    'Set TEST_DATABASE_URL or copy .env.test.example to .env.test.',
  );
}

const pool = new Pool({ connectionString });
let db: PoolClient;

beforeAll(() => {
  const require = createRequire(import.meta.url);
  execFileSync(
    process.execPath,
    [require.resolve('prisma/build/index.js'), 'migrate', 'deploy'],
    {
      env: { ...process.env, DATABASE_URL: connectionString },
      stdio: 'inherit',
    },
  );
}, 30_000);

beforeEach(async () => {
  db = await pool.connect();
  await db.query('BEGIN');
});

afterEach(async () => {
  if (db) {
    try {
      await db.query('ROLLBACK');
    } finally {
      db.release();
    }
  }
});

afterAll(() => pool.end());

async function insertUser(email: string = `${randomUUID()}@example.test`) {
  const { rows } = await db.query<{ id: number }>(
    'INSERT INTO users (email, password_hash) VALUES ($1, $2) RETURNING id',
    [email, 'test-password-hash'],
  );
  return rows[0].id;
}

async function insertEvent(code: string = randomUUID(), seatsAvailable = 1) {
  const { rows } = await db.query<{ id: number }>(
    `INSERT INTO events (code, name, venue, category, start_time, price_in_cents, seats_available)
     VALUES ($1, 'Test event', 'Test venue', 'Music', '2030-01-01T12:00:00Z', 2500, $2)
     RETURNING id`,
    [code, seatsAvailable],
  );
  return rows[0].id;
}

async function insertBooking(userId: number, eventId: number, tickets: number) {
  const { rows } = await db.query<{ id: number }>(
    `INSERT INTO bookings (user_id, event_id, tickets, total_price_in_cents)
     VALUES ($1, $2, $3, 2500) RETURNING id`,
    [userId, eventId, tickets],
  );
  return rows[0].id;
}

test('rejects duplicate email addresses', async () => {
  const email = `${randomUUID()}@example.test`;
  await insertUser(email);

  await expect(insertUser(email)).rejects.toMatchObject({
    code: '23505',
    constraint: 'users_email_key',
  });
});

test('rejects duplicate event codes', async () => {
  const code = randomUUID();
  await insertEvent(code);

  await expect(insertEvent(code)).rejects.toMatchObject({
    code: '23505',
    constraint: 'events_code_key',
  });
});

test('allows zero available seats and rejects a negative seat count', async () => {
  const eventId = await insertEvent(randomUUID(), 0);

  await expect(
    db.query('UPDATE events SET seats_available = -1 WHERE id = $1', [eventId]),
  ).rejects.toMatchObject({
    code: '23514',
    constraint: 'events_seats_available_nonnegative',
  });
});

test('allows one ticket and rejects a booking with zero tickets', async () => {
  const userId = await insertUser();
  const eventId = await insertEvent();
  await insertBooking(userId, eventId, 1);

  await expect(insertBooking(userId, eventId, 0)).rejects.toMatchObject({
    code: '23514',
    constraint: 'bookings_tickets_positive',
  });
});

test('rejects deleting an event that has a booking', async () => {
  const userId = await insertUser();
  const eventId = await insertEvent();
  await insertBooking(userId, eventId, 1);

  await expect(
    db.query('DELETE FROM events WHERE id = $1', [eventId]),
  ).rejects.toMatchObject({
    code: '23503',
    constraint: 'bookings_event_id_fkey',
  });
});

test('rejects a negative event price', async () => {
  const eventId = await insertEvent();

  await expect(
    db.query('UPDATE events SET price_cents = -1 WHERE id = $1', [eventId]),
  ).rejects.toMatchObject({
    code: '23514',
    constraint: 'events_price_cents_nonnegative',
  });
});

test('rejects a negative booking total', async () => {
  const userId = await insertUser();
  const eventId = await insertEvent();
  const bookingId = await insertBooking(userId, eventId, 1);

  await expect(
    db.query('UPDATE bookings SET total_price_cents = -1 WHERE id = $1', [
      bookingId,
    ]),
  ).rejects.toMatchObject({
    code: '23514',
    constraint: 'bookings_total_price_cents_nonnegative',
  });
});

test.each([
  ['events', 'starts_at'],
  ['events', 'category'],
  ['bookings', 'user_id'],
  ['bookings', 'event_id'],
])('has a B-tree index on %s(%s)', async (table, column) => {
  const { rows } = await db.query<{ indexdef: string }>(
    `SELECT indexdef FROM pg_indexes
     WHERE schemaname = current_schema() AND tablename = $1`,
    [table],
  );

  expect(rows.map(({ indexdef }) => indexdef.split(' USING ')[1])).toContain(
    `btree (${column})`,
  );
});
