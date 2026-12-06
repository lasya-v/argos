import { createApp } from './app.js';
import { loadConfig } from './config.js';
import { createDataStore } from './store/dataStore.js';

async function main() {
  const config = loadConfig();
  const store = await createDataStore(config);
  const { app } = createApp(store, config);

  const server = app.listen(config.port, () => {
    console.log(
      `[Argos Authority Backend] Listening on http://localhost:${config.port} (mode=${store.mode})`
    );
  });

  const shutdown = async () => {
    await store.stopRealtime?.();
    server.close(() => {
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error('[Argos Startup Failure]', err instanceof Error ? err.message : err);
  process.exit(1);
});
