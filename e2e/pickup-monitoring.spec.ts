import { test, expect } from '@playwright/test';

test.describe('Pickup Monitoring E2E Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    
    // Mock controller authentication
    await page.evaluate(() => {
      localStorage.setItem('auth_token', 'mock-controller-token');
      localStorage.setItem('user_role', 'controller');
      localStorage.setItem('user_id', '1');
      localStorage.setItem('store_id', '1');
    });
    
    await page.goto('/dashboard');
  });

  test('should display pickup monitoring widget with overdue alerts', async ({ page }) => {
    // Requirement 3.1, 3.2 - Pickup monitoring display
    await test.step('Verify pickup monitoring widget is visible', async () => {
      await expect(page.locator('[data-testid="pickup-monitoring-widget"]')).toBeVisible();
    });

    await test.step('Mock overdue pickup alert', async () => {
      // Simulate an overdue pickup by mocking API response
      await page.route('**/api/orders/pickup-alerts', async route => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([
            {
              orderId: 'ORDER-001',
              riderName: 'Test Rider',
              timeOverdue: 25,
              orderTitle: 'Overdue Test Order'
            }
          ])
        });
      });

      // Refresh to trigger API call
      await page.reload();
      
      // Verify alert is displayed
      await expect(page.locator('[data-testid="pickup-alert-ORDER-001"]')).toBeVisible();
      await expect(page.locator('[data-testid="pickup-alert-ORDER-001"]')).toContainText('Overdue Test Order');
      await expect(page.locator('[data-testid="pickup-alert-ORDER-001"]')).toContainText('25 minutes overdue');
    });
  });

  test('should handle pickup alert actions', async ({ page }) => {
    // Mock overdue pickup alert
    await page.route('**/api/orders/pickup-alerts', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            orderId: 'ORDER-002',
            riderName: 'Alert Test Rider',
            timeOverdue: 30,
            orderTitle: 'Alert Action Test Order'
          }
        ])
      });
    });

    await page.reload();

    await test.step('Test reassign action', async () => {
      // Mock reassign API
      await page.route('**/api/orders/ORDER-002/reassign', async route => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true })
        });
      });

      await page.click('[data-testid="pickup-alert-ORDER-002"] [data-testid="reassign-button"]');
      
      // Verify confirmation dialog
      await expect(page.locator('[data-testid="reassign-confirmation"]')).toBeVisible();
      await page.click('[data-testid="confirm-reassign"]');
      
      // Verify success message
      await expect(page.locator('[data-testid="reassign-success"]')).toBeVisible();
    });

    await test.step('Test contact rider action', async () => {
      await page.click('[data-testid="pickup-alert-ORDER-002"] [data-testid="contact-button"]');
      
      // Verify contact modal opens
      await expect(page.locator('[data-testid="contact-rider-modal"]')).toBeVisible();
      await expect(page.locator('[data-testid="rider-contact-info"]')).toContainText('Alert Test Rider');
    });

    await test.step('Test dismiss alert action', async () => {
      await page.click('[data-testid="pickup-alert-ORDER-002"] [data-testid="dismiss-button"]');
      
      // Verify alert is removed
      await expect(page.locator('[data-testid="pickup-alert-ORDER-002"]')).not.toBeVisible();
    });
  });

  test('should allow OTL users to configure pickup timeouts', async ({ page }) => {
    // Switch to OTL user
    await page.evaluate(() => {
      localStorage.setItem('user_role', 'otl');
    });
    
    await page.reload();

    await test.step('Access timeout settings', async () => {
      await page.click('[data-testid="pickup-timeout-settings"]');
      await expect(page.locator('[data-testid="timeout-configuration"]')).toBeVisible();
    });

    await test.step('Update timeout value', async () => {
      // Mock settings update API
      await page.route('**/api/settings/pickup-timeout', async route => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true, timeoutMinutes: 30 })
        });
      });

      await page.fill('[data-testid="timeout-minutes"]', '30');
      await page.click('[data-testid="save-timeout"]');
      
      // Verify success message
      await expect(page.locator('[data-testid="timeout-update-success"]')).toBeVisible();
    });
  });
});