import { test, expect } from '@playwright/test';

test.describe('Action Logging E2E Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('should log all user actions across different roles', async ({ page }) => {
    // Requirement 4.1, 4.2, 4.3 - Comprehensive action logging

    await test.step('Test Controller actions logging', async () => {
      // Mock controller authentication
      await page.evaluate(() => {
        localStorage.setItem('auth_token', 'mock-controller-token');
        localStorage.setItem('user_role', 'controller');
        localStorage.setItem('user_id', '1');
      });

      await page.goto('/dashboard');

      // Mock action logging API
      let loggedActions: any[] = [];
      await page.route('**/api/logs/action', async route => {
        const request = route.request();
        const postData = request.postDataJSON();
        loggedActions.push(postData);

        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true })
        });
      });

      // Perform various controller actions
      await page.click('[data-testid="create-order-tab"]');
      await page.fill('[data-testid="order-title"]', 'Logging Test Order');
      await page.click('[data-testid="submit-order"]');

      // Verify actions were logged
      expect(loggedActions).toHaveLength(3); // tab click, form fill, submit
      expect(loggedActions[0]).toMatchObject({
        userRole: 'controller',
        actionType: 'navigation',
        resourceType: 'tab'
      });
      expect(loggedActions[2]).toMatchObject({
        userRole: 'controller',
        actionType: 'create',
        resourceType: 'order'
      });
    });

    await test.step('Test OTL actions logging', async () => {
      // Switch to OTL user
      await page.evaluate(() => {
        localStorage.setItem('user_role', 'otl');
        localStorage.setItem('user_id', '2');
      });

      await page.reload();

      let otlActions: any[] = [];
      await page.route('**/api/logs/action', async route => {
        const request = route.request();
        const postData = request.postDataJSON();
        otlActions.push(postData);

        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true })
        });
      });

      // Perform OTL-specific actions
      await page.click('[data-testid="pickup-timeout-settings"]');
      await page.fill('[data-testid="timeout-minutes"]', '25');
      await page.click('[data-testid="save-timeout"]');

      // Verify OTL actions were logged
      expect(otlActions).toHaveLength(3);
      expect(otlActions[2]).toMatchObject({
        userRole: 'otl',
        actionType: 'update',
        resourceType: 'settings'
      });
    });

    await test.step('Test Regional Manager actions logging', async () => {
      // Switch to Regional Manager
      await page.evaluate(() => {
        localStorage.setItem('user_role', 'regional_manager');
        localStorage.setItem('user_id', '3');
      });

      await page.reload();

      let regionalActions: any[] = [];
      await page.route('**/api/logs/action', async route => {
        const request = route.request();
        const postData = request.postDataJSON();
        regionalActions.push(postData);

        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true })
        });
      });

      // Access regional dashboard
      await page.click('[data-testid="regional-dashboard-tab"]');

      // Verify regional manager actions were logged
      expect(regionalActions).toHaveLength(1);
      expect(regionalActions[0]).toMatchObject({
        userRole: 'regional_manager',
        actionType: 'navigation',
        resourceType: 'dashboard'
      });
    });
  });

  test('should display action logs with proper permissions', async ({ page }) => {
    // Requirement 4.3, 4.4 - Permission-based log access

    await test.step('Test admin can view all logs', async () => {
      // Mock admin authentication
      await page.evaluate(() => {
        localStorage.setItem('user_role', 'central_admin');
        localStorage.setItem('user_id', '4');
      });

      await page.goto('/dashboard');

      // Mock comprehensive logs API response
      await page.route('**/api/logs/actions', async route => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([
            {
              id: 1,
              userId: 1,
              userRole: 'controller',
              actionType: 'create',
              resourceType: 'order',
              resourceId: 'ORDER-001',
              timestamp: new Date().toISOString()
            },
            {
              id: 2,
              userId: 2,
              userRole: 'otl',
              actionType: 'update',
              resourceType: 'settings',
              resourceId: 'timeout-config',
              timestamp: new Date().toISOString()
            }
          ])
        });
      });

      await page.click('[data-testid="action-logs-tab"]');

      // Verify admin can see all logs
      await expect(page.locator('[data-testid="action-log-1"]')).toBeVisible();
      await expect(page.locator('[data-testid="action-log-2"]')).toBeVisible();
    });

    await test.step('Test controller sees limited logs', async () => {
      // Switch to controller
      await page.evaluate(() => {
        localStorage.setItem('user_role', 'controller');
        localStorage.setItem('user_id', '1');
      });

      await page.reload();

      // Mock filtered logs API response
      await page.route('**/api/logs/actions', async route => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([
            {
              id: 1,
              userId: 1,
              userRole: 'controller',
              actionType: 'create',
              resourceType: 'order',
              resourceId: 'ORDER-001',
              timestamp: new Date().toISOString()
            }
          ])
        });
      });

      await page.click('[data-testid="action-logs-tab"]');

      // Verify controller only sees their own logs
      await expect(page.locator('[data-testid="action-log-1"]')).toBeVisible();
      await expect(page.locator('[data-testid="action-log-2"]')).not.toBeVisible();
    });
  });

  test('should maintain audit trail for order status changes', async ({ page }) => {
    // Requirement 4.4, 4.5 - Order status history

    await page.evaluate(() => {
      localStorage.setItem('user_role', 'controller');
      localStorage.setItem('user_id', '1');
    });

    await page.goto('/dashboard');

    let auditTrail: any[] = [];
    await page.route('**/api/logs/action', async route => {
      const request = route.request();
      const postData = request.postDataJSON();
      auditTrail.push(postData);

      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true })
      });
    });

    // Create order
    await page.click('[data-testid="create-order-tab"]');
    await page.fill('[data-testid="order-title"]', 'Audit Trail Test');
    await page.click('[data-testid="submit-order"]');

    // Assign order
    await page.click('[data-testid="assignment-type-manual"]');
    await page.waitForSelector('[data-testid="rider-recommendation-item"]');
    await page.click('[data-testid="rider-recommendation-item"]:first-child [data-testid="select-rider"]');

    // Verify complete audit trail
    const orderActions = auditTrail.filter(action => action.resourceType === 'order');
    expect(orderActions.length).toBeGreaterThan(0);

    // Verify order creation was logged
    const createAction = orderActions.find(action => action.actionType === 'create');
    expect(createAction).toBeDefined();
    expect(createAction.details).toMatchObject({
      orderTitle: 'Audit Trail Test'
    });

    // Verify assignment was logged
    const assignAction = orderActions.find(action => action.actionType === 'assign');
    expect(assignAction).toBeDefined();
  });
});