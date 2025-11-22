import { test, expect } from '@playwright/test';

test.describe('Integration Validation Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    
    // Mock controller authentication
    await page.evaluate(() => {
      localStorage.setItem('auth_token', 'mock-controller-token');
      localStorage.setItem('user_role', 'controller');
      localStorage.setItem('user_id', '1');
      localStorage.setItem('store_id', '1');
    });
  });

  test('should integrate order creation with pickup monitoring', async ({ page }) => {
    // Requirements 1.1, 1.2, 3.1, 3.2 - Complete workflow integration
    
    await page.goto('/dashboard');
    
    await test.step('Create order and verify monitoring starts', async () => {
      let monitoringStarted = false;
      
      // Mock order creation API
      await page.route('**/api/orders', async route => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ 
            success: true, 
            orderId: 'ORDER-INTEGRATION-001',
            assignedRiderId: 1
          })
        });
      });

      // Mock pickup monitoring start
      await page.route('**/api/orders/ORDER-INTEGRATION-001/monitor', async route => {
        monitoringStarted = true;
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true, monitoringActive: true })
        });
      });

      // Create and assign order
      await page.click('[data-testid="create-order-tab"]');
      await page.fill('[data-testid="order-title"]', 'Integration Test Order');
      await page.fill('[data-testid="order-description"]', 'Testing integration');
      await page.fill('[data-testid="pickup-location"]', 'Integration Pickup');
      await page.fill('[data-testid="delivery-location"]', 'Integration Delivery');
      await page.fill('[data-testid="customer-name"]', 'Integration Customer');
      await page.fill('[data-testid="customer-phone"]', '+1234567890');
      
      await page.click('[data-testid="assignment-type-manual"]');
      await page.waitForSelector('[data-testid="rider-recommendation-item"]');
      await page.click('[data-testid="rider-recommendation-item"]:first-child [data-testid="select-rider"]');
      
      await page.click('[data-testid="submit-order"]');
      
      // Verify order creation success
      await expect(page.locator('[data-testid="success-message"]')).toBeVisible();
      
      // Verify monitoring was started
      expect(monitoringStarted).toBe(true);
    });

    await test.step('Verify pickup monitoring alerts appear', async () => {
      // Mock overdue pickup alert
      await page.route('**/api/orders/pickup-alerts', async route => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([
            {
              orderId: 'ORDER-INTEGRATION-001',
              riderName: 'Integration Test Rider',
              timeOverdue: 25,
              orderTitle: 'Integration Test Order'
            }
          ])
        });
      });

      // Navigate to monitoring widget
      await page.click('[data-testid="monitoring-tab"]');
      
      // Verify alert appears
      await expect(page.locator('[data-testid="pickup-alert-ORDER-INTEGRATION-001"]')).toBeVisible();
      await expect(page.locator('[data-testid="pickup-alert-ORDER-INTEGRATION-001"]')).toContainText('Integration Test Order');
    });
  });

  test('should integrate action logging across all components', async ({ page }) => {
    // Requirement 4.1, 4.2, 4.3 - Comprehensive logging integration
    
    await page.goto('/dashboard');
    
    const loggedActions: any[] = [];
    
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

    await test.step('Verify navigation actions are logged', async () => {
      await page.click('[data-testid="create-order-tab"]');
      
      // Verify navigation was logged
      const navigationLog = loggedActions.find(log => 
        log.actionType === 'navigation' && log.resourceType === 'tab'
      );
      expect(navigationLog).toBeDefined();
      expect(navigationLog.details.tabName).toBe('create-order');
    });

    await test.step('Verify form interactions are logged', async () => {
      await page.fill('[data-testid="order-title"]', 'Logging Integration Test');
      await page.fill('[data-testid="order-description"]', 'Testing comprehensive logging');
      
      // Verify form interactions were logged
      const formLogs = loggedActions.filter(log => 
        log.actionType === 'form_interaction'
      );
      expect(formLogs.length).toBeGreaterThan(0);
    });

    await test.step('Verify order operations are logged', async () => {
      // Mock order creation
      await page.route('**/api/orders', async route => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ 
            success: true, 
            orderId: 'ORDER-LOG-001'
          })
        });
      });

      await page.fill('[data-testid="pickup-location"]', 'Log Test Pickup');
      await page.fill('[data-testid="delivery-location"]', 'Log Test Delivery');
      await page.fill('[data-testid="customer-name"]', 'Log Test Customer');
      await page.fill('[data-testid="customer-phone"]', '+1234567890');
      
      await page.click('[data-testid="submit-order"]');
      
      // Verify order creation was logged
      const orderLog = loggedActions.find(log => 
        log.actionType === 'create' && log.resourceType === 'order'
      );
      expect(orderLog).toBeDefined();
      expect(orderLog.details.orderTitle).toBe('Logging Integration Test');
    });

    await test.step('Verify assignment actions are logged', async () => {
      await page.click('[data-testid="assignment-type-manual"]');
      await page.waitForSelector('[data-testid="rider-recommendation-item"]');
      await page.click('[data-testid="rider-recommendation-item"]:first-child [data-testid="select-rider"]');
      
      // Verify assignment was logged
      const assignmentLog = loggedActions.find(log => 
        log.actionType === 'assign' && log.resourceType === 'order'
      );
      expect(assignmentLog).toBeDefined();
    });
  });

  test('should integrate with existing authentication system', async ({ page }) => {
    await test.step('Verify JWT token validation', async () => {
      // Test with invalid token
      await page.evaluate(() => {
        localStorage.setItem('auth_token', 'invalid-token');
      });

      await page.goto('/dashboard');
      
      // Should redirect to login or show error
      await expect(page.locator('[data-testid="auth-error"]')).toBeVisible();
    });

    await test.step('Verify role-based component rendering', async () => {
      // Test controller role
      await page.evaluate(() => {
        localStorage.setItem('auth_token', 'valid-controller-token');
        localStorage.setItem('user_role', 'controller');
      });

      await page.goto('/dashboard');
      
      // Controller should see order creation
      await expect(page.locator('[data-testid="create-order-tab"]')).toBeVisible();
      
      // Switch to rider role
      await page.evaluate(() => {
        localStorage.setItem('user_role', 'rider');
      });

      await page.reload();
      
      // Rider should not see order creation
      await expect(page.locator('[data-testid="create-order-tab"]')).not.toBeVisible();
    });
  });

  test('should integrate with existing database schema', async ({ page }) => {
    await page.goto('/dashboard');
    
    await test.step('Verify order data persistence', async () => {
      // Mock database integration
      let savedOrderData: any = null;
      
      await page.route('**/api/orders', async route => {
        const request = route.request();
        savedOrderData = request.postDataJSON();
        
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ 
            success: true, 
            orderId: 'ORDER-DB-001',
            ...savedOrderData
          })
        });
      });

      await page.click('[data-testid="create-order-tab"]');
      await page.fill('[data-testid="order-title"]', 'Database Integration Test');
      await page.fill('[data-testid="order-description"]', 'Testing DB integration');
      await page.fill('[data-testid="pickup-location"]', 'DB Test Pickup');
      await page.fill('[data-testid="delivery-location"]', 'DB Test Delivery');
      await page.fill('[data-testid="customer-name"]', 'DB Test Customer');
      await page.fill('[data-testid="customer-phone"]', '+1234567890');
      await page.fill('[data-testid="parcel-count"]', '3');
      
      await page.click('[data-testid="submit-order"]');
      
      // Verify data structure matches schema
      expect(savedOrderData).toMatchObject({
        title: 'Database Integration Test',
        description: 'Testing DB integration',
        pickupLocation: 'DB Test Pickup',
        deliveryLocation: 'DB Test Delivery',
        customerName: 'DB Test Customer',
        customerPhone: '+1234567890',
        parcelCount: 3
      });
    });

    await test.step('Verify action log data structure', async () => {
      let logData: any = null;
      
      await page.route('**/api/logs/action', async route => {
        const request = route.request();
        logData = request.postDataJSON();
        
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true })
        });
      });

      await page.click('[data-testid="orders-tab"]');
      
      // Verify log data structure
      expect(logData).toMatchObject({
        userId: expect.any(Number),
        userRole: 'controller',
        actionType: expect.any(String),
        resourceType: expect.any(String),
        timestamp: expect.any(String)
      });
    });
  });

  test('should integrate with existing UI component library', async ({ page }) => {
    await page.goto('/dashboard');
    
    await test.step('Verify consistent component usage', async () => {
      await page.click('[data-testid="create-order-tab"]');
      
      // Check that form uses existing UI components
      const inputElements = await page.locator('input[class*="border"], input[class*="rounded"]').count();
      expect(inputElements).toBeGreaterThan(0);
      
      const buttonElements = await page.locator('button[class*="bg-"], button[class*="hover:"]').count();
      expect(buttonElements).toBeGreaterThan(0);
    });

    await test.step('Verify theme consistency', async () => {
      // Check for consistent color classes
      const primaryElements = await page.locator('[class*="bg-blue"], [class*="text-blue"]').count();
      expect(primaryElements).toBeGreaterThan(0);
      
      // Check for consistent spacing classes
      const spacedElements = await page.locator('[class*="p-"], [class*="m-"], [class*="space-"]').count();
      expect(spacedElements).toBeGreaterThan(0);
    });
  });

  test('should handle error scenarios gracefully', async ({ page }) => {
    await page.goto('/dashboard');
    
    await test.step('Handle API failures gracefully', async () => {
      // Mock API failure
      await page.route('**/api/orders', async route => {
        await route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'Internal server error' })
        });
      });

      await page.click('[data-testid="create-order-tab"]');
      await page.fill('[data-testid="order-title"]', 'Error Test Order');
      await page.fill('[data-testid="order-description"]', 'Testing error handling');
      await page.fill('[data-testid="pickup-location"]', 'Error Test Pickup');
      await page.fill('[data-testid="delivery-location"]', 'Error Test Delivery');
      await page.fill('[data-testid="customer-name"]', 'Error Test Customer');
      await page.fill('[data-testid="customer-phone"]', '+1234567890');
      
      await page.click('[data-testid="submit-order"]');
      
      // Verify error is displayed gracefully
      await expect(page.locator('[data-testid="error-message"]')).toBeVisible();
      await expect(page.locator('[data-testid="error-message"]')).toContainText('server error');
      
      // Verify form remains functional
      await expect(page.locator('[data-testid="submit-order"]')).toBeEnabled();
    });

    await test.step('Handle network failures', async () => {
      // Mock network failure
      await page.route('**/api/riders/recommendations', async route => {
        await route.abort('failed');
      });

      await page.click('[data-testid="assignment-type-manual"]');
      
      // Verify graceful fallback
      await expect(page.locator('[data-testid="recommendation-error"]')).toBeVisible();
      await expect(page.locator('[data-testid="fallback-assignment"]')).toBeVisible();
    });
  });
});