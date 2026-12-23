import { createHmac, randomUUID } from 'node:crypto';
import { test, expect, Payments } from './fixtures';

test('retry is booked once @smoke', async ({ payments }) => {
  const key = randomUUID();
  const first = await (await payments.create(100, key)).json();
  const retry = await (await payments.create(100, key)).json();
  expect(retry.id).toBe(first.id);
  await payments.approve(first.id);
  await expect.poll(async () => (await payments.get(`${first.id}/ledger`)).length).toBe(2);
});

test('concurrent approvals execute once', async ({ payments }) => {
  const { id } = await (await payments.create()).json();
  const results = await Promise.all([payments.approve(id, 'ravi'), payments.approve(id, 'meera')]);
  expect(results.map(r => r.status()).sort()).toEqual([200, 409]);
});

test('maker cannot approve own payment', async ({ payments }) => {
  const { id } = await (await payments.create()).json();
  expect((await payments.approve(id, 'asha')).status()).toBe(403);
});

test('another tenant cannot read a payment', async ({ payments, request }) => {
  const { id } = await (await payments.create()).json();
  const other = new Payments(request, randomUUID());
  expect(await other.get(id)).toEqual({ error: 'Not found' });
});

test('late failure webhook cannot overwrite settled', async ({ payments, request }) => {
  const { id } = await (await payments.create()).json();
  await payments.approve(id);
  await expect.poll(async () => (await payments.get(id)).status).toBe('SETTLED');
  const data = JSON.stringify({ id, status: 'FAILED' });
  const signature = createHmac('sha256', 'demo-secret').update(data).digest('hex');
  const res = await request.post('/webhooks/gateway', { data, headers: { 'x-signature': signature, 'content-type': 'application/json' } });
  expect((await res.json()).status).toBe('SETTLED');
});
