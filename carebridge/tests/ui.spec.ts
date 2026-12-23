import AxeBuilder from '@axe-core/playwright';
import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';

test('patient books a slot @smoke', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Patient').fill('synthetic-patient');
  await page.getByLabel('Slot').fill(randomUUID());
  await page.getByRole('button', { name: 'Book slot' }).click();
  await expect(page.getByRole('status')).toHaveText('Booked');
});

test('page has no detectable accessibility violations', async ({ page }) => {
  await page.goto('/');
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});
