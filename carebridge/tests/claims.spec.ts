import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';

const as = (user: string, role: string) => ({ 'x-user': user, 'x-role': role });

test('denied claim is appealed and approved, with audit @smoke', async ({ request }) => {
  const patient = randomUUID();
  const created = await request.post('/claims', { headers: { ...as('dr-rao', 'doctor'), 'x-patient': patient } });
  const { id } = await created.json();
  const move = (to: string, user: string, role: string) =>
    request.post(`/claims/${id}/${to}`, { headers: as(user, role) });

  expect((await move('approved', patient, 'patient')).status()).toBe(403);
  await move('denied', 'ins-1', 'adjudicator');
  await move('appealed', patient, 'patient');
  const final = await (await move('approved', 'ins-1', 'adjudicator')).json();
  expect(final.audit).toEqual(['SUBMITTED', 'DENIED', 'APPEALED', 'APPROVED']);
  expect((await move('denied', 'ins-1', 'adjudicator')).status()).toBe(409);
  const stranger = await request.get(`/claims/${id}`, { headers: as(randomUUID(), 'patient') });
  expect(stranger.status()).toBe(404);
});

test('only one patient gets the last slot', async ({ request }) => {
  const slot = randomUUID();
  const results = await Promise.all(['p1', 'p2'].map(p =>
    request.post(`/slots/${slot}`, { headers: as(p, 'patient') })));
  expect(results.map(r => r.status()).sort()).toEqual([201, 409]);
});
