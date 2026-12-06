import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import helmet from 'helmet';
import type { AppConfig } from './config.js';
import { EventBus } from './realtime/eventBus.js';
import { createAlertRoutes } from './routes/alertRoutes.js';
import { createEventRoutes } from './routes/eventRoutes.js';
import { createFundRoutes } from './routes/fundRoutes.js';
import { createReportRoutes } from './routes/reportRoutes.js';
import type { DataStore } from './store/dataStore.js';

export function createApp(store: DataStore, config: AppConfig) {
  const app = express();
  const eventBus = new EventBus();

  store.startRealtime?.(eventBus);

  app.set('trust proxy', 1);
  app.use(
    helmet({
      contentSecurityPolicy: false
    })
  );
  app.use(
    cors({
      origin: config.corsOrigin.split(',').map((origin) => origin.trim())
    })
  );
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'argos-authority-backend',
      storageMode: store.mode
    });
  });

  app.use('/api/alerts', createAlertRoutes(store, eventBus));
  app.use('/api/reports', createReportRoutes(store, eventBus));
  app.use('/api/funds', createFundRoutes(store, eventBus));
  app.use('/api/events', createEventRoutes(eventBus));

  app.use('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found' });
  });

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const message =
      config.nodeEnv === 'production'
        ? 'Internal server error'
        : err instanceof Error
          ? err.message
          : 'Internal server error';
    if (config.nodeEnv !== 'test') {
      console.error('[Argos Backend Error]', err);
    }
    res.status(500).json({ error: message });
  });

  return { app, eventBus };
}
