const DEFAULT_INTERVAL_MINUTES = 10;
const DEFAULT_TIMEOUT_SECONDS = 10;
// Node timers silently fire after 1 ms when the delay exceeds this value.
const MAX_TIMER_DELAY_MS = 2 ** 31 - 1;

export function loadConfig(env) {
  return {
    port: readPort(env),
    logEnabled: readLogEnabled(env),
    targetUrl: readHttpUrl(env, 'TARGET_URL'),
    intervalMs: readDurationMs(env, 'CHECK_INTERVAL_MINUTES', DEFAULT_INTERVAL_MINUTES, 60_000),
    timeoutMs: readDurationMs(env, 'REQUEST_TIMEOUT_SECONDS', DEFAULT_TIMEOUT_SECONDS, 1_000),
    email: {
      apiKey: readRequired(env, 'SENDGRID_API_KEY'),
      from: readRequired(env, 'ALERT_EMAIL_FROM'),
      to: readRequired(env, 'ALERT_EMAIL_TO'),
    },
  };
}

function readLogEnabled(env) {
  const value = env.LOG_ENABLED?.trim().toLowerCase();
  if (value === undefined || value === 'true') return true;
  if (value === 'false') return false;
  throw new Error('LOG_ENABLED must be true or false');
}

function readPort(env) {
  const value = readRequired(env, 'PORT');
  const port = Number(value);
  if (!/^\d+$/.test(value) || port < 1 || port > 65535) {
    throw new Error('PORT must be an integer between 1 and 65535');
  }
  return port;
}

function readRequired(env, name) {
  const value = env[name]?.trim();
  if (!value) {
    throw new Error(`Missing required setting: ${name}`);
  }
  return value;
}

function readHttpUrl(env, name) {
  const value = readRequired(env, name);
  if (!URL.canParse(value) || !['http:', 'https:'].includes(new URL(value).protocol)) {
    throw new Error(`${name} must be a full http:// or https:// URL`);
  }
  return value;
}

function readDurationMs(env, name, defaultValue, unitMs) {
  const durationMs = Number(env[name]?.trim() || defaultValue) * unitMs;
  if (!(durationMs >= 1 && durationMs <= MAX_TIMER_DELAY_MS)) {
    throw new Error(`${name} must be a positive number no larger than ${Math.floor(MAX_TIMER_DELAY_MS / unitMs)}`);
  }
  return Math.round(durationMs);
}
