import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { test } from 'node:test';
import { startServer } from '../src/server.js';

test('serves the health endpoint on the configured port', async (t) => {
  const reservation = createServer();
  reservation.listen(0, '127.0.0.1');
  await once(reservation, 'listening');
  const { port } = reservation.address();
  await new Promise((resolve, reject) => {
    reservation.close((error) => error ? reject(error) : resolve());
  });

  const server = await startServer(port);
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  }));

  const health = await fetch(`http://127.0.0.1:${port}/health`);
  assert.equal(health.status, 200);
  assert.equal(await health.text(), 'OK\n');
  assert.equal((await fetch(`http://127.0.0.1:${port}/missing`)).status, 404);
  assert.equal((await fetch(`http://127.0.0.1:${port}/health`, { method: 'POST' })).status, 404);
});

test('reports an unavailable port', async (t) => {
  const server = await startServer(0);
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  }));
  await assert.rejects(startServer(server.address().port), { code: 'EADDRINUSE' });
});

test('does not log server startup when informational logging is disabled', async (t) => {
  const log = t.mock.method(console, 'log', () => {});
  const server = await startServer(0, false);
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  }));
  assert.equal(log.mock.callCount(), 0);
});
