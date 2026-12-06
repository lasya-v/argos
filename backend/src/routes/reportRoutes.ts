import { Router } from 'express';
import { z } from 'zod';
import type { EventBus } from '../realtime/eventBus.js';
import type { DataStore } from '../store/dataStore.js';
import { REPORT_STATUSES, type ReportStatus } from '../store/types.js';

const AUTHORITY_OPERATOR_NAME = 'Authority Portal';

const updateStatusSchema = z.object({
  status: z.enum(REPORT_STATUSES)
});

export function createReportRoutes(store: DataStore, eventBus: EventBus): Router {
  const router = Router();

  router.get('/', async (req, res, next) => {
    try {
      const rawStatus = req.query.status as string | undefined;
      let statusFilter: ReportStatus | undefined;

      if (rawStatus && rawStatus !== 'ALL') {
        const parsed = z.enum(REPORT_STATUSES).safeParse(rawStatus);
        if (!parsed.success) {
          res.status(400).json({ error: 'Invalid status filter' });
          return;
        }
        statusFilter = parsed.data;
      }

      const reports = await store.listReports(statusFilter);
      res.json({ reports });
    } catch (err) {
      next(err);
    }
  });

  router.patch('/:id/status', async (req, res, next) => {
    try {
      const parsed = updateStatusSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid report status' });
        return;
      }

      const reportId = String(req.params.id);
      const updated = await store.updateReportStatus(
        reportId,
        parsed.data.status,
        AUTHORITY_OPERATOR_NAME
      );

      if (!updated) {
        res.status(404).json({ error: 'Citizen report not found' });
        return;
      }

      await store.writeAuditLog({
        authority_name: AUTHORITY_OPERATOR_NAME,
        action: 'UPDATE_REPORT_STATUS',
        target_type: 'citizen_reports',
        target_id: reportId,
        details: { status: parsed.data.status }
      });

      if (store.mode === 'supabase') {
        eventBus.broadcast('report:updated', updated);
      }

      res.json({ report: updated });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
