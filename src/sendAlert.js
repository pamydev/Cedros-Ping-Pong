const SENDGRID_URL = 'https://api.sendgrid.com/v3/mail/send';
const SENDGRID_TIMEOUT_MS = 15_000;

export async function sendAlert({ apiKey, from, to }, { url, detail, checkedAt }) {
  const response = await fetch(SENDGRID_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      personalizations: [{ to: [{ email: to }] }],
      from: { email: from },
      subject: `Host check failed: ${url}`,
      content: [
        {
          type: 'text/plain',
          value: `The host did not respond with status 200.\n\nURL: ${url}\nResult: ${detail}\nChecked at: ${checkedAt.toISOString()}\n`,
        },
      ],
    }),
    signal: AbortSignal.timeout(SENDGRID_TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new Error(`SendGrid returned HTTP ${response.status}: ${await response.text()}`);
  }
}
