import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import { createApp } from '../app.js';
import type { AppConfig } from '../config.js';
import { MemoryStore } from '../store/memoryStore.js';

function createTestServer() {
  const store = new MemoryStore();
  const config: AppConfig = {
    nodeEnv: 'test',
    port: 0,
    corsOrigin: 'http://localhost:5173',
    storageMode: 'memory'
  };
  const { app } = createApp(store, config);
  const server = http.createServer(app);
  return { server, store };
}

async function startServer(server: http.Server): Promise<string> {
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  if (!addr || typeof addr === 'string') {
    throw new Error('Failed to bind test server');
  }
  return `http://127.0.0.1:${addr.port}`;
}

test('health, alerts, reports, and funds end-to-end API flow', async () => {
  const { server } = createTestServer();
  const baseUrl = await startServer(server);

  try {
    // 1. Health endpoint
    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const healthBody = (await healthRes.json()) as { status: string; storageMode: string };
    assert.equal(healthBody.status, 'ok');
    assert.equal(healthBody.storageMode, 'memory');

    // 2. SOS Alerts list, simulate, and acknowledge
    const alertsRes = await fetch(`${baseUrl}/api/alerts`);
    assert.equal(alertsRes.status, 200);
    const { alerts } = (await alertsRes.json()) as {
      alerts: Array<{ id: string; acknowledged: boolean; lat: number; lng: number }>;
    };
    assert.ok(alerts.length >= 2);
    assert.equal(typeof alerts[0].lat, 'number');
    assert.equal(typeof alerts[0].lng, 'number');

    const unack = alerts.find((a) => !a.acknowledged);
    assert.ok(unack);
    const ackRes = await fetch(`${baseUrl}/api/alerts/${unack.id}/acknowledge`, {
      method: 'POST'
    });
    assert.equal(ackRes.status, 200);
    const ackBody = (await ackRes.json()) as {
      alert: { acknowledged: boolean; acknowledged_by: string };
    };
    assert.equal(ackBody.alert.acknowledged, true);
    assert.equal(ackBody.alert.acknowledged_by, 'Authority Portal');

    // 3. Citizen Feed reports status updates across all 4 required categories
    const reportsRes = await fetch(`${baseUrl}/api/reports`);
    assert.equal(reportsRes.status, 200);
    const { reports } = (await reportsRes.json()) as {
      reports: Array<{ id: string; status: string }>;
    };
    assert.ok(reports.length >= 1);

    for (const nextStatus of ['IN PROGRESS', 'ESCALATION REQUIRED', 'SOLVED', 'NOT SOLVED']) {
      const patchRes = await fetch(`${baseUrl}/api/reports/${reports[0].id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus })
      });
      assert.equal(patchRes.status, 200);
      const patched = (await patchRes.json()) as { report: { status: string } };
      assert.equal(patched.report.status, nextStatus);
    }

    const invalidStatusRes = await fetch(`${baseUrl}/api/reports/${reports[0].id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'UNKNOWN' })
    });
    assert.equal(invalidStatusRes.status, 400);

    // 4. Fund allocations: default categories + add, update, delete
    const fundsRes = await fetch(`${baseUrl}/api/funds`);
    assert.equal(fundsRes.status, 200);
    const { funds } = (await fundsRes.json()) as {
      funds: Array<{ id: string; category_name: string; allocated_amount: number }>;
    };
    const names = funds.map((f) => f.category_name);
    assert.ok(names.includes('INFRASTRUCTURE'));
    assert.ok(names.includes('ROADS'));
    assert.ok(names.includes('FOOD AND SHELTER'));

    const createFundRes = await fetch(`${baseUrl}/api/funds`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        category_name: 'MEDICAL RELIEF',
        description: 'Emergency trauma kits and field clinics',
        allocated_amount: 1500000,
        color_hex: '#df6e2d'
      })
    });
    assert.equal(createFundRes.status, 201);
    const createdFund = (await createFundRes.json()) as {
      fund: { id: string; category_name: string; allocated_amount: number };
    };
    assert.equal(createdFund.fund.category_name, 'MEDICAL RELIEF');

    const updateFundRes = await fetch(`${baseUrl}/api/funds/${createdFund.fund.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ allocated_amount: 1750000 })
    });
    assert.equal(updateFundRes.status, 200);
    const updatedFund = (await updateFundRes.json()) as {
      fund: { allocated_amount: number };
    };
    assert.equal(updatedFund.fund.allocated_amount, 1750000);

    const deleteFundRes = await fetch(`${baseUrl}/api/funds/${createdFund.fund.id}`, {
      method: 'DELETE'
    });
    assert.equal(deleteFundRes.status, 200);
  } finally {
    server.close();
  }
});
