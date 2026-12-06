import { Router } from 'express';
import type { EventBus } from '../realtime/eventBus.js';

export function createEventRoutes(eventBus: EventBus): Router {
  const router = Router();

  router.get('/', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    eventBus.addClient(res);

    const heartbeat = setInterval(() => {
      try {
        res.write(': heartbeat\n\n');
      } catch {
        clearInterval(heartbeat);
        eventBus.removeClient(res);
      }
    }, 25000);

    req.on('close', () => {
      clearInterval(heartbeat);
      eventBus.removeClient(res);
    });
  });

  return router;
}
