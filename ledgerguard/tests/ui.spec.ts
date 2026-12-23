import AxeBuilder from '@axe-core/playwright';
import { Page } from '@playwright/test';
import { test, expect } from './fixtures';

async function signIn(page: Page, tenant: string, user: string, role: string) {
  await page.goto('/');
  await page.getByLabel('Company').fill(tenant);
  await page.getByLabel('User').fill(user);
  await page.getByLabel('Role').fill(role);
}

test('maker creates and checker approves @smoke', async ({ page, browser, payments }) => {
  await signIn(page, payments.tenant, 'asha', 'maker');
  await page.getByLabel('Amount in paise').fill('5000');
  await page.getByRole('button', { name: 'Create payment' }).click();
  await expect(page.getByRole('status')).toHaveText('PENDING');
  const id = await page.getByLabel('Payment ID').inputValue();

  const context = await browser.newContext();
  const checker = await context.newPage();
  await signIn(checker, payments.tenant, 'ravi', 'checker');
  await checker.getByLabel('Payment ID').fill(id);
  await checker.getByRole('button', { name: 'Approve payment' }).click();
  await expect(checker.getByRole('status')).toHaveText('PROCESSING');
  await context.close();
});

test('page has no detectable accessibility violations', async ({ page }) => {
  await page.goto('/');
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});
