import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { request } from 'node:http';
import { createConnection, createServer } from 'node:net';
import process from 'node:process';
import { setTimeout } from 'node:timers/promises';
import { expect, test } from 'vitest';

const host = '127.0.0.1';

async function freePort() {
  const socket = createServer();
  socket.listen(0, host);
  await once(socket, 'listening');
  const address = socket.address();
  if (!address || typeof address === 'string')
    throw new Error('Expected a TCP port');
  const closed = once(socket, 'close');
  socket.close();
  await closed;
  return address.port;
}

function isListening(port: number) {
  return new Promise<boolean>((resolve) => {
    const socket = createConnection({ host, port });
    socket.once('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.once('error', () => resolve(false));
  });
}

async function waitFor(condition: () => Promise<boolean>, message: string) {
  const deadline = Date.now() + 5000;
  do {
    if (await condition()) return;
    await setTimeout(25);
  } while (Date.now() < deadline);
  throw new Error(message);
}

test.each(['SIGTERM', 'SIGINT'] as const)(
  'on %s stops accepting requests and drains an in-flight request before exit',
  async (signal) => {
    const DATABASE_URL = process.env.TEST_DATABASE_URL;
    if (!DATABASE_URL)
      throw new Error('Set TEST_DATABASE_URL for the shutdown test');

    const port = await freePort();
    const child = spawn(
      process.execPath,
      ['--import', 'tsx', 'src/server.ts'],
      {
        env: {
          ...process.env,
          NODE_ENV: 'test',
          DATABASE_URL,
          PORT: String(port),
          JWT_SECRET: 'shutdown-test-key'.repeat(3),
          JWT_EXPIRES_IN: '1h',
        },
        stdio: 'ignore',
      },
    );
    const exited = once(child, 'exit');
    let pending: ReturnType<typeof request> | undefined;

    try {
      await waitFor(async () => {
        try {
          const response = await fetch(`http://${host}:${port}/health/ready`, {
            signal: AbortSignal.timeout(250),
          });
          await response.arrayBuffer();
          return response.status === 200;
        } catch {
          return false;
        }
      }, 'Server did not become ready');

      pending = request({
        host,
        port,
        method: 'POST',
        path: '/api/auth/login',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': 2,
          Expect: '100-continue',
        },
      });
      const outgoing = pending;
      const completed = new Promise<number | Error>((resolve) => {
        outgoing.once('response', (response) => {
          response.resume();
          response.once('end', () => resolve(response.statusCode ?? 0));
        });
        outgoing.once('error', resolve);
      });
      const accepted = once(outgoing, 'continue');
      outgoing.flushHeaders();
      await accepted;

      child.kill(signal);
      await waitFor(
        async () => !(await isListening(port)),
        'Server kept accepting new connections',
      );
      outgoing.end('{}');

      expect(await completed).toBe(400);
      await expect(exited).resolves.toEqual([0, null]);
    } finally {
      pending?.destroy();
      if (child.exitCode === null && child.signalCode === null)
        child.kill('SIGKILL');
      await exited;
    }
  },
  15_000,
);
