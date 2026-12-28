import { checkHost } from './checkHost.js';
import { sendAlert } from './sendAlert.js';

export async function runCheck({ targetUrl, timeoutMs, email, logEnabled = true }) {
  const checkedAt = new Date();
  const { isUp, detail } = await checkHost(targetUrl, timeoutMs);
  if (logEnabled) {
    console.log(`${checkedAt.toISOString()} ${isUp ? 'UP' : 'DOWN'} ${targetUrl} (${detail})`);
  }

  if (isUp) return;

  try {
    await sendAlert(email, { url: targetUrl, detail, checkedAt });
    if (logEnabled) console.log(`Alert email to ${email.to} accepted by SendGrid`);
  } catch (error) {
    // An email failure must not stop the monitoring loop.
    console.error(`${new Date().toISOString()} Could not send alert email:`, error);
  }
}

export async function startMonitor(config) {
  await runCheck(config);
  // Scheduling after each check finishes prevents overlapping checks.
  setTimeout(() => startMonitor(config), config.intervalMs);
}
