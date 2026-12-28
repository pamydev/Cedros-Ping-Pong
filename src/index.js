import { loadConfig } from './config.js';
import { startMonitor } from './monitor.js';
import { startServer } from './server.js';

let server;
try {
  const config = loadConfig(process.env);
  server = await startServer(config.port, config.logEnabled);
  await startMonitor(config);
} catch (error) {
  server?.close();
  console.error(error.message);
  process.exitCode = 1;
}
