# Production credentials and settings

Use the order column below. In Render, put API secrets in the **Environment** panel or the Blueprint setup prompt. Values prefixed with `VITE_` are embedded in the browser bundle at build time and are public.

| Order | Variable | Consumer | Secret | Source | Exact format and validation | Safe example |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `DATABASE_URL` | API and one-time seed | Yes | Neon **Connect**, with connection pooling disabled | A direct PostgreSQL URI. Zod accepts `postgres:` or `postgresql:` and requires a hostname. Preserve the Neon connection parameters, including `sslmode=require`. | `postgresql://ROLE:PASSWORD@NEON_HOST/DB?sslmode=require` |
| 1 | `JWT_SECRET` | API | Yes | Generate a dedicated value with `openssl rand -hex 32` | At least 32 characters after trimming. Keep the generated value stable across deploys. | `REPLACE_WITH_64_RANDOM_HEX_CHARACTERS` |
| 1 | `PORT` | API | No | Render sets it for web services. The image defaults to `10000`. | Zod coerces an integer from 1 to 65535. | `10000` |
| 1 | `NODE_ENV` | API | No | Blueprint and image defaults | Set `production`. This variable is outside the Zod schema. The logger treats `test` specially, and local development uses `development`. | `production` |
| 1 | `JWT_EXPIRES_IN` | API | No | Blueprint default or your choice | Positive whole seconds, or a positive integer followed by `s`, `m`, `h`, or `d`. It must convert to a safe positive integer in seconds. | `1h` |
| 1 | `TRUST_PROXY` | API | No | Blueprint sets one trusted hop | Nonnegative 32-bit integer hop count. The app defaults to zero, which ignores forwarded client IPs. Match the count to your verified ingress path. | `1` |
| 1 | `RATE_LIMIT_WINDOW_MS` | API | No | Blueprint default or your choice | Optional integer from 1 to 2147483647. The app defaults to 900000 ms. | `900000` |
| 1 | `AUTH_RATE_LIMIT_MAX` | API | No | Blueprint default or your choice | Optional integer from 1 to 2147483647. The app defaults to 10. | `10` |
| 1 | `GLOBAL_RATE_LIMIT_MAX` | API | No | Blueprint default or your choice | Optional integer from 1 to 2147483647, strictly greater than the effective auth limit. The app defaults to 300. | `300` |
| 1 | `NODE_VERSION` | Render static build | No | Blueprint | Render's Node selector. Use a range with a ceiling to stay on Node 22 and meet the project minimum. | `>=22.13.0 <23` |
| 2 | `VITE_API_URL` | Client build | No | Public API URL in Render | Required for a production build. The build validates an HTTP(S) origin with an optional final slash. Production should use HTTPS. | `https://eventhub-api.example.test` |
| 2 | `CORS_ORIGINS` | API | No | Public static site URL in Render | Comma-separated exact HTTP(S) origins. Zod trims entries and requires the canonical origin with no path or trailing slash. A blank list allows zero browser origins. | `https://eventhub-client.example.test` |
| 3 | `ADMIN_EMAIL` | One-time API seed | No | Choose your admin email | Zod trims and lowercases it, validates email format, and caps it at 254 characters. | `admin@example.test` |
| 3 | `ADMIN_PASSWORD` | One-time API seed | Yes | Choose a unique password or use a password manager | Zod requires at least 8 characters and bcrypt limits the UTF-8 representation to 72 bytes. | `REPLACE_WITH_A_UNIQUE_ADMIN_PASSWORD` |

## Deployment order

1. Create the Neon database and copy its direct connection URI. Generate the API signing secret. During Blueprint creation supply both API secrets and use the public `.example.test` origins above for the two URL fields until Render assigns the actual service URLs.
2. Open each Render service and copy its public HTTPS URL. Set the API's `CORS_ORIGINS` to the static site's URL and the static site's `VITE_API_URL` to the API's URL. Save each change with a deploy. The static site needs a new build so Vite embeds the updated URL.
3. Once API readiness returns 200, seed the first admin from a local terminal using the Neon URI and the two admin variables. The admin variables are used for that one command. On Render Free, this also avoids needing a service shell.

## Local and CI differences

- Local development uses the Compose database at `127.0.0.1:5442`. Tests use `TEST_DATABASE_URL` against port `5443` locally and the isolated PostgreSQL service on port `5432` in GitHub Actions.
- Compose uses `POSTGRES_DB`, `POSTGRES_USER`, and `POSTGRES_PASSWORD` when creating local databases. Neon supplies the production database name, role, and password inside `DATABASE_URL`.
- Local API examples use port `3000` and local browser origins on `5173`. Set the actual ports you use in `server/.env` and `client/.env`. The optional container overlay has a fixed local API port of `4301` and takes `JWT_SECRET` from the invoking shell.
- GitHub Actions uses disposable database credentials and a placeholder client API origin for the build. Render uses the linked GitHub repository and builds the Docker image itself. This setup needs neither a registry password nor a Render or Neon API token.

[Neon connection setup](https://neon.com/docs/connect/connect-from-any-app) · [Render Blueprint reference](https://render.com/docs/blueprint-spec) · [Render Node version settings](https://render.com/docs/node-version)
