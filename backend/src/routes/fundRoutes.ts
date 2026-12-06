import { Router } from 'express';
import { z } from 'zod';
import type { EventBus } from '../realtime/eventBus.js';
import type { DataStore } from '../store/dataStore.js';

const AUTHORITY_OPERATOR_NAME = 'Authority Portal';
const hexColorRegex = /^#[0-9A-Fa-f]{6}$/;

const createFundSchema = z.object({
  category_name: z.string().trim().min(2, 'Category name is required').max(64),
  description: z.string().trim().max(400).default(''),
  allocated_amount: z.number().min(0, 'Amount must be non-negative').max(1_000_000_000_000),
  color_hex: z.string().regex(hexColorRegex, 'Color must be a valid 6-digit hex code')
});

const updateFundSchema = z
  .object({
    category_name: z.string().trim().min(2).max(64).optional(),
    description: z.string().trim().max(400).optional(),
    allocated_amount: z.number().min(0).max(1_000_000_000_000).optional(),
    color_hex: z.string().regex(hexColorRegex, 'Color must be a valid 6-digit hex code').optional()
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update'
  });

export function createFundRoutes(store: DataStore, eventBus: EventBus): Router {
  const router = Router();

  router.get('/', async (_req, res, next) => {
    try {
      const funds = await store.listFunds();
      res.json({ funds });
    } catch (err) {
      next(err);
    }
  });

  router.post('/', async (req, res, next) => {
    try {
      const parsed = createFundSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid fund category' });
        return;
      }

      const created = await store.createFund(parsed.data, AUTHORITY_OPERATOR_NAME);

      await store.writeAuditLog({
        authority_name: AUTHORITY_OPERATOR_NAME,
        action: 'CREATE_FUND_CATEGORY',
        target_type: 'fund_allocations',
        target_id: created.id,
        details: { category_name: created.category_name, allocated_amount: created.allocated_amount }
      });

      if (store.mode === 'supabase') {
        eventBus.broadcast('fund:changed', { action: 'created', fund: created });
      }

      res.status(201).json({ fund: created });
    } catch (err) {
      if (err instanceof Error && err.message.includes('already exists')) {
        res.status(409).json({ error: err.message });
        return;
      }
      next(err);
    }
  });

  router.patch('/:id', async (req, res, next) => {
    try {
      const parsed = updateFundSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid fund update' });
        return;
      }

      const fundId = String(req.params.id);
      const updated = await store.updateFund(fundId, parsed.data, AUTHORITY_OPERATOR_NAME);
      if (!updated) {
        res.status(404).json({ error: 'Fund category not found' });
        return;
      }

      await store.writeAuditLog({
        authority_name: AUTHORITY_OPERATOR_NAME,
        action: 'UPDATE_FUND_CATEGORY',
        target_type: 'fund_allocations',
        target_id: fundId,
        details: parsed.data
      });

      if (store.mode === 'supabase') {
        eventBus.broadcast('fund:changed', { action: 'updated', fund: updated });
      }

      res.json({ fund: updated });
    } catch (err) {
      if (err instanceof Error && err.message.includes('already exists')) {
        res.status(409).json({ error: err.message });
        return;
      }
      next(err);
    }
  });

  router.delete('/:id', async (req, res, next) => {
    try {
      const fundId = String(req.params.id);
      const deleted = await store.deleteFund(fundId, AUTHORITY_OPERATOR_NAME);
      if (!deleted) {
        res.status(404).json({ error: 'Fund category not found' });
        return;
      }

      await store.writeAuditLog({
        authority_name: AUTHORITY_OPERATOR_NAME,
        action: 'DELETE_FUND_CATEGORY',
        target_type: 'fund_allocations',
        target_id: fundId
      });

      if (store.mode === 'supabase') {
        eventBus.broadcast('fund:changed', { action: 'deleted', id: fundId });
      }

      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
