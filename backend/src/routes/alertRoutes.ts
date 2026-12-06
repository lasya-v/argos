import { Router } from 'express';
import { z } from 'zod';
import type { EventBus } from '../realtime/eventBus.js';
import type { DataStore } from '../store/dataStore.js';
import { ALERT_SEVERITIES } from '../store/types.js';

const AUTHORITY_OPERATOR_NAME = 'Authority Portal';

const createAlertSchema = z.object({
  alert_type: z.string().trim().min(2).max(60).default('URGENT ALERT'),
  message: z.string().trim().min(3).max(500),
  severity: z.enum(ALERT_SEVERITIES).default('critical'),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  citizen_name: z.string().trim().max(100).nullable().optional()
});

export function createAlertRoutes(store: DataStore, eventBus: EventBus): Router {
  const router = Router();

  router.get('/', async (_req, res, next) => {
    try {
      const alerts = await store.listAlerts();
      res.json({ alerts });
    } catch (err) {
      next(err);
    }
  });

  router.post('/:id/acknowledge', async (req, res, next) => {
    try {
      const id = String(req.params.id);
      const updated = await store.acknowledgeAlert(id, AUTHORITY_OPERATOR_NAME);
      if (!updated) {
        res.status(404).json({ error: 'Alert not found' });
        return;
      }

      await store.writeAuditLog({
        authority_name: AUTHORITY_OPERATOR_NAME,
        action: 'ACKNOWLEDGE_ALERT',
        target_type: 'sos_alerts',
        target_id: id
      });

      if (store.mode === 'supabase') {
        eventBus.broadcast('alert:acknowledged', updated);
      }

      res.json({ alert: updated });
    } catch (err) {
      next(err);
    }
  });

  router.post('/simulate', async (req, res, next) => {
    try {
      const parsed = createAlertSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid alert payload' });
        return;
      }
      const created = await store.createAlert(parsed.data);
      await store.writeAuditLog({
        authority_name: AUTHORITY_OPERATOR_NAME,
        action: 'DISPATCH_TEST_ALERT',
        target_type: 'sos_alerts',
        target_id: created.id
      });

      if (store.mode === 'supabase') {
        eventBus.broadcast('alert:created', created);
      }

      res.status(201).json({ alert: created });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
