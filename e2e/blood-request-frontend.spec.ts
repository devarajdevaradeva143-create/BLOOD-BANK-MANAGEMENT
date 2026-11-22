import { test, expect } from '@playwright/test';

test.use({ baseURL: 'http://localhost:5174' });

test.describe('Blood-Request Frontend (Hospital)', () => {
  test('loads the hospital login page', async ({ page }) => {
    await page.goto('/hospital/login');
    await expect(page).toHaveURL(/\/hospital\/login/);
    await expect(page.getByPlaceholder(/hospital@example.com/i)).toBeVisible();
    await expect(page.getByPlaceholder(/Enter your password/i)).toBeVisible();
  });

  test('rejects empty credentials with validation error', async ({ page }) => {
    await page.goto('/hospital/login');
    await page.getByRole('button', { name: /Sign In/i }).click();
    await expect(page.getByText(/Please enter your email and password./i)).toBeVisible();
  });

  test('shows demo login button', async ({ page }) => {
    await page.goto('/hospital/login');
    await expect(page.getByRole('button', { name: /Try Demo Hospital/i })).toBeVisible();
  });
});
