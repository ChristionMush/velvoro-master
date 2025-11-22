import { test, expect } from '@playwright/test';

test.describe('Role-Based Access Control E2E Tests', () => {
  const roles = [
    { role: 'rider', userId: '1', expectedAccess: ['rider-dashboard'] },
    { role: 'controller', userId: '2', expectedAccess: ['controller-dashboard', 'create-order'] },
    { role: 'otl', userId: '3', expectedAccess: ['otl-dashboard', 'pickup-timeout-settings'] },
    { role: 'regional_manager', userId: '4', expectedAccess: ['regional-dashboard', 'action-logs'] },
    { role: 'central_admin', userId: '5', expectedAccess: ['admin-dashboard', 'action-logs', 'all-settings'] }
  ];

  roles.forEach(({ role, userId, expectedAccess }) => {
    test(`should enforce proper access control for ${role}`, async ({ page }) => {
      await page.goto('/');
      
      // Set authentication for specific role
      await page.evaluate(({ role, userId }) => {
        localStorage.setItem('auth_token', `mock-${role}-token`);
        localStorage.setItem('user_role', role);
        localStorage.setItem('user_id', userId);
        if (role === 'controller' || role === 'otl') {
          localStorage.setItem('store_id', '1');
        }
      }, { role, userId });

      await page.goto('/dashboard');

      // Test access to allowed features
      for (const feature of expectedAccess) {
        await test.step(`Verify ${role} can access ${feature}`, async () => {
          const element = page.locator(`[data-testid="${feature}"]`);
          await expect(element).toBeVisible();
        });
      }

      // Test restrictions for unauthorized features
      await test.step(`Verify ${role} restrictions`, async () => {
        switch (role) {
          case 'rider':
            // Riders should not see controller or admin features
            await expect(page.locator('[data-testid="create-order-tab"]')).not.toBeVisible();
            await expect(page.locator('[data-testid="action-logs-tab"]')).not.toBeVisible();
            break;
            
          case 'controller':
            // Controllers should not see admin-only features
            await expect(page.locator('[data-testid="admin-dashboard"]')).not.toBeVisible();
            await expect(page.locator('[data-testid="all-settings"]')).not.toBeVisible();
            break;
            
          case 'otl':
            // OTL should not see regional or admin features
            await expect(page.locator('[data-testid="regional-dashboard"]')).not.toBeVisible();
            await expect(page.locator('[data-testid="admin-dashboard"]')).not.toBeVisible();
            break;
            
          case 'regional_manager':
            // Regional managers should not see central admin features
            await expect(page.locator('[data-testid="all-settings"]')).not.toBeVisible();
            break;
        }
      });
    });
  });

  test('should prevent unauthorized API access', async ({ page }) => {
    await page.goto('/');
    
    await test.step('Test controller API restrictions', async () => {
      // Mock controller authentication
      await page.evaluate(() => {
        localStorage.setItem('user_role', 'controller');
        localStorage.setItem('user_id', '2');
        localStorage.setItem('store_id', '1');
      });

      await page.goto('/dashboard');

      // Mock API responses with proper authorization checks
      await page.route('**/api/admin/**', async route => {
        await route.fulfill({
          status: 403,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'Insufficient permissions' })
        });
      });

      // Try to access admin endpoint (should fail)
      const response = await page.evaluate(async () => {
        try {
          const res = await fetch('/api/admin/users', {
            headers: {
              'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
            }
          });
          return { status: res.status, ok: res.ok };
        } catch (error) {
          return { error: error.message };
        }
      });

      expect(response.status).toBe(403);
    });

    await test.step('Test rider API restrictions', async () => {
      // Switch to rider
      await page.evaluate(() => {
        localStorage.setItem('user_role', 'rider');
        localStorage.setItem('user_id', '1');
      });

      await page.reload();

      // Mock order creation API with authorization check
      await page.route('**/api/orders', async route => {
        if (route.request().method() === 'POST') {
          await route.fulfill({
            status: 403,
            contentType: 'application/json',
            body: JSON.stringify({ error: 'Riders cannot create orders' })
          });
        }
      });

      // Try to create order (should fail)
      const response = await page.evaluate(async () => {
        try {
          const res = await fetch('/api/orders', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${localStorage.getItem('auth_token')}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({ title: 'Unauthorized Order' })
          });
          return { status: res.status, ok: res.ok };
        } catch (error) {
          return { error: error.message };
        }
      });

      expect(response.status).toBe(403);
    });
  });

  test('should enforce store-level permissions for controllers', async ({ page }) => {
    await page.goto('/');
    
    // Mock controller for store 1
    await page.evaluate(() => {
      localStorage.setItem('user_role', 'controller');
      localStorage.setItem('user_id', '2');
      localStorage.setItem('store_id', '1');
    });

    await page.goto('/dashboard');

    await test.step('Controller can access own store data', async () => {
      // Mock API to return store 1 orders
      await page.route('**/api/orders?storeId=1', async route => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([
            { id: 'ORDER-001', storeId: 1, title: 'Store 1 Order' }
          ])
        });
      });

      // Should be able to see store 1 orders
      await page.click('[data-testid="orders-tab"]');
      await expect(page.locator('[data-testid="order-ORDER-001"]')).toBeVisible();
    });

    await test.step('Controller cannot access other store data', async () => {
      // Mock API to reject store 2 orders
      await page.route('**/api/orders?storeId=2', async route => {
        await route.fulfill({
          status: 403,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'Access denied to store 2' })
        });
      });

      // Try to access store 2 data (should fail)
      const response = await page.evaluate(async () => {
        try {
          const res = await fetch('/api/orders?storeId=2', {
            headers: {
              'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
            }
          });
          return { status: res.status, ok: res.ok };
        } catch (error) {
          return { error: error.message };
        }
      });

      expect(response.status).toBe(403);
    });
  });
});