# Cedros Ping Pong

Checks a host on a schedule and emails you through SendGrid when it does not respond with HTTP 200.

## Requirements

- Node.js 20.6 or newer (no dependencies to install)
- A SendGrid API key with "Mail Send" permission
- A [verified sender](https://www.twilio.com/docs/sendgrid/for-developers/sending-email/sender-identity) in SendGrid

## Setup

```sh
cp .env.example .env   # then fill in the values
npm start
```

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `PORT` | yes | | Port for the HTTP health server (1–65535) |
| `LOG_ENABLED` | no | `true` | Set to `false` to hide informational console logs; errors remain visible |
| `TARGET_URL` | yes | | Full URL to check |
| `CHECK_INTERVAL_MINUTES` | no | `10` | Time between checks |
| `REQUEST_TIMEOUT_SECONDS` | no | `10` | Time to wait for the host |
| `SENDGRID_API_KEY` | yes | | SendGrid API key |
| `ALERT_EMAIL_FROM` | yes | | Verified sender address |
| `ALERT_EMAIL_TO` | yes | | Alert recipient |

## Running with PM2

With PM2 installed and `.env` configured, run:

```sh
pm2 start ecosystem.config.cjs
pm2 logs cedros-ping-pong
```

After changing `.env`, run `pm2 restart cedros-ping-pong`. To stop the app, run
`pm2 stop cedros-ping-pong`.

## Behavior

- `GET /health` returns HTTP 200 while the server is running. It does not report the monitored host's status.
- The first check runs at startup.
- Every failed check sends an email, so a long outage produces one email per interval.
- SendGrid request failures are logged to the terminal with error details; monitoring continues.
- SendGrid acceptance does not guarantee delivery. Check SendGrid activity for later delivery failures.
- Redirects count as failures, so set `TARGET_URL` to the final address.
- The process must stay running; use a process manager such as systemd or pm2 on a server.

## Tests

```sh
npm test
```
