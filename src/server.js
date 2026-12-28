import { once } from 'node:events';
import { createServer } from 'node:http';

export async function startServer(port, logEnabled = true) {
  const server = createServer((request, response) => {
    if (request.method === 'GET' && request.url === '/health') {
      response.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
      response.end('OK\n');
      return;
    }

    response.writeHead(404);
    response.end();
  });

  server.listen(port);
  await once(server, 'listening');
  if (logEnabled) console.log(`Health server listening on port ${port}`);
  return server;
}
