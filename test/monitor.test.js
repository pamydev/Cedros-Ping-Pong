import assert from 'node:assert/strict';
import { afterEach, beforeEach, mock, test } from 'node:test';
import { format } from 'node:util';
import { loadConfig } from '../src/config.js';
import { runCheck } from '../src/monitor.js';

const env = {
  PORT: '3000',
  TARGET_URL: 'https://example.com/health',
  SENDGRID_API_KEY: 'test-key',
  ALERT_EMAIL_FROM: 'from@example.com',
  ALERT_EMAIL_TO: 'to@example.com',
};

beforeEach(() => {
  mock.method(console, 'log', () => {});
  mock.method(console, 'error', () => {});
});

afterEach(() => mock.restoreAll());

function mockFetch(hostResponse, sendGridStatus = 202) {
  return mock.method(globalThis, 'fetch', async (url) => {
    if (url !== env.TARGET_URL) return new Response(null, { status: sendGridStatus });
    if (hostResponse instanceof Error) throw hostResponse;
    return new Response(null, { status: hostResponse });
  });
}

test('sends no email when the host responds with 200', async () => {
  const fetchMock = mockFetch(200);

  await runCheck(loadConfig(env));

  assert.equal(fetchMock.mock.callCount(), 1);
});

for (const [name, hostResponse] of [
  ['another 2xx status', 204],
  ['a redirect', 301],
  ['a server error', 500],
  ['a network error', new TypeError('fetch failed')],
]) {
  test(`emails the recipient on ${name}`, async () => {
    const fetchMock = mockFetch(hostResponse);

    await runCheck(loadConfig(env));

    assert.equal(fetchMock.mock.callCount(), 2);
    const [, request] = fetchMock.mock.calls[1].arguments;
    assert.equal(request.headers.Authorization, 'Bearer test-key');
    assert.equal(JSON.parse(request.body).personalizations[0].to[0].email, env.ALERT_EMAIL_TO);
  });
}

test('keeps running when SendGrid rejects the email', async () => {
  mock.method(globalThis, 'fetch', async (url) => {
    if (url === env.TARGET_URL) return new Response(null, { status: 500 });
    return new Response('Invalid API key', { status: 401 });
  });

  await runCheck(loadConfig(env));

  const log = format(...console.error.mock.calls[0].arguments);
  assert.match(log, /Could not send alert email/);
  assert.match(log, /HTTP 401: Invalid API key/);
});

test('logs the underlying cause when SendGrid cannot be reached', async () => {
  const cause = Object.assign(new Error('DNS lookup failed'), { code: 'ENOTFOUND' });
  mock.method(globalThis, 'fetch', async (url) => {
    if (url === env.TARGET_URL) return new Response(null, { status: 500 });
    throw new TypeError('fetch failed', { cause });
  });

  await runCheck(loadConfig(env));

  const log = format(...console.error.mock.calls[0].arguments);
  assert.match(log, /Could not send alert email/);
  assert.match(log, /fetch failed/);
  assert.match(log, /ENOTFOUND/);
  assert.match(log, /DNS lookup failed/);
});

test('reports SendGrid acceptance without claiming delivery', async () => {
  mockFetch(500);

  await runCheck(loadConfig(env));

  const log = console.log.mock.calls.map((call) => format(...call.arguments)).join('\n');
  assert.match(log, /accepted by SendGrid/);
  assert.doesNotMatch(log, /email sent/);
});

test('disabling logs suppresses check and email acceptance messages', async () => {
  const fetchMock = mockFetch(500);

  await runCheck(loadConfig({ ...env, LOG_ENABLED: 'false' }));

  assert.equal(fetchMock.mock.callCount(), 2);
  assert.equal(console.log.mock.callCount(), 0);
});

test('email failures remain visible when logs are disabled', async () => {
  mockFetch(500, 401);

  await runCheck(loadConfig({ ...env, LOG_ENABLED: 'false' }));

  assert.equal(console.log.mock.callCount(), 0);
  assert.match(format(...console.error.mock.calls[0].arguments), /HTTP 401/);
});

test('informational logging defaults to enabled and validates its setting', () => {
  assert.equal(loadConfig(env).logEnabled, true);
  assert.equal(loadConfig({ ...env, LOG_ENABLED: 'true' }).logEnabled, true);
  assert.equal(loadConfig({ ...env, LOG_ENABLED: 'false' }).logEnabled, false);
  assert.throws(() => loadConfig({ ...env, LOG_ENABLED: '' }), /LOG_ENABLED/);
  assert.throws(() => loadConfig({ ...env, LOG_ENABLED: 'yes' }), /LOG_ENABLED/);
});

test('rejects missing or invalid settings', () => {
  assert.throws(() => loadConfig({ ...env, PORT: '' }), /PORT/);
  for (const port of ['0', '65536', '1.5', 'abc']) {
    assert.throws(() => loadConfig({ ...env, PORT: port }), /PORT/);
  }
  assert.throws(() => loadConfig({ ...env, SENDGRID_API_KEY: '' }), /SENDGRID_API_KEY/);
  assert.throws(() => loadConfig({ ...env, TARGET_URL: 'example.com' }), /TARGET_URL/);
  assert.throws(() => loadConfig({ ...env, CHECK_INTERVAL_MINUTES: 'ten' }), /CHECK_INTERVAL_MINUTES/);
  assert.throws(() => loadConfig({ ...env, CHECK_INTERVAL_MINUTES: '999999' }), /CHECK_INTERVAL_MINUTES/);
});
