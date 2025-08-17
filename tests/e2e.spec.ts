import { test, expect } from '@playwright/test';

test('landing renders and has buttons', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('One‑time • Starter Kit')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Open embedded checkout' })).toBeVisible();
});
