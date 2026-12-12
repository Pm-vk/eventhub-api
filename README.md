## Overview

## Tech Stack

## Setup

Docker Compose uses host ports 5442 for development and 5443 for tests to avoid clashing with local PostgreSQL instances.

### Backend

Use Node.js 22.13 or newer on the Node 22 line, or Node.js 24. With Docker running, start the development database from the repo root.

```sh
docker compose up -d --wait postgres-dev
cd server
npm ci
cp -n .env.example .env
openssl rand -hex 32
```

Paste the generated value into `JWT_SECRET` in `server/.env`, then apply the migrations and start the API.

```sh
npx prisma migrate deploy
npm run dev
```

The default API is `http://localhost:3000`. To create a local admin, set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `server/.env` and run `node --env-file=.env --import tsx prisma/seed.ts` from `server/`.

### Frontend

With the API running, open a second terminal from the repo root.

```sh
cd client
npm ci
npm run dev
```

Open `http://localhost:5173`. The client defaults to `http://localhost:3000`. For a different API URL, copy `client/.env.example` to `client/.env` and update `VITE_API_URL`. Keep the browser origin in the server's `CORS_ORIGINS` list.

## API

## Testing and Coverage

## Architecture and Scaling

## My AI Usage

## Screenshots
