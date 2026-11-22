import { test, expect } from '@playwright/test';

test.use({ baseURL: 'http://localhost:5175' });

test.describe('Aegis Frontend (District Admin / SuperAdmin)', () => {
  test('loads the login page', async ({ page }) => {
    await page.goto('/login');
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByPlaceholder(/Enter your admin ID/i)).toBeVisible();
    await expect(page.getByPlaceholder(/Enter your PIN/i)).toBeVisible();
  });

  test('logs in as DistrictAdmin and redirects to dashboard', async ({ page }) => {
    await page.goto('/login');
    await page.getByPlaceholder(/Enter your admin ID/i).fill('DIST-QA');
    await page.getByPlaceholder(/Enter your PIN/i).fill('Qa@1234');
    await page.getByRole('button', { name: /Sign in/i }).click();
    await expect(page).toHaveURL(/\/dashboard/);
  });

  test('logs in as SuperAdmin and redirects to superadmin dashboard', async ({ page }) => {
    await page.goto('/login');
    await page.getByPlaceholder(/Enter your admin ID/i).fill('SUPER-QA');
    await page.getByPlaceholder(/Enter your PIN/i).fill('Admin@123');
    await page.getByRole('button', { name: /Sign in/i }).click();
    await expect(page).toHaveURL(/\/superadmin\/dashboard/);
  });

  test('rejects empty credentials with validation error', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: /Sign in/i }).click();
    await expect(page.getByText(/ID and PIN are required/i)).toBeVisible();
  });
});
