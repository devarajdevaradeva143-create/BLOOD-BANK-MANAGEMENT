import { test, expect } from '@playwright/test';

test.use({ baseURL: 'http://localhost:5173' });

test.describe('Donor Frontend', () => {
  test('loads the donor login page', async ({ page }) => {
    await page.goto('/login');
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByPlaceholder(/Enter your email address/i)).toBeVisible();
    await expect(page.getByPlaceholder(/Enter your password/i)).toBeVisible();
  });

  test('rejects empty email with validation error', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: /Login/i }).click();
    await expect(page.getByText(/Please enter your email address./i)).toBeVisible();
  });

  test('shows register button', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByRole('button', { name: /Register/i })).toBeVisible();
  });
});
