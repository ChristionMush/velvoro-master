import { test, expect } from '@playwright/test';
import { TestHelpers, testUsers, mockOrders, performanceThresholds } from './test-config';

test.describe('Complete System Validation', () => {
  test('should validate complete controller order creation workflow end-to-end', async ({ page }) => {
    // This test validates ALL requirements in a single comprehensive workflow
    
    await test.step('Setup and Authentication', async () => {
      await page.goto('/');
      await TestHelpers.authenticateUser(page, 'controller');
      await TestHelpers.setupCommonMocks(page);
      await page.goto('/dashboard');
    });

    await test.step('Requirement 5.1 - Verify Bonus Works branding on startup', async () => {
      await page.goto('/');
      await expect(page.locator('[data-testid="bonus-works-branding"]')).toBeVisible();
      await expect(page.locator('[data-testid="bonus-works-branding"]')).toContainText('Powered by Bonus Works');
    });

    await test.step('Requirements 1.1, 1.2 - Complete order creation with all fields', async () => {
      await page.goto('/dashboard');
      await page.click('[data-testid="create-order-tab"]');
      
      // Verify form is visible
      await expect(page.locator('[data-testid="order-creation-form"]')).toBeVisible();
      
      // Fill all required fields (Requirement 1.1)
      await page.fill('[data-testid="order-title"]', 'Complete System Test Order');
      await page.fill('[data-testid="order-description"]', 'Testing complete system integration');
      await page.fill('[data-testid="pickup-location"]', '123 System Test Pickup Street');
      await page.fill('[data-testid="delivery-location"]', '456 System Test Delivery Avenue');
      await page.fill('[data-testid="customer-name"]', 'System Test Customer');
      await page.fill('[data-testid="customer-phone"]', '+1234567890');
      
      // Fill additional fields (Requirement 1.2)
      await page.fill('[data-testid="parcel-count"]', '3');
      await page.check('[data-testid="qr-code-visible"]');
      await page.fill('[data-testid="customer-delivery-code"]', 'SYS123');
      await page.selectOption('[data-testid="delivery-alerts"]', ['sms', 'email']);
    });

    await test.step('Requirements 1.3, 2.1, 2.2 - Manual assignment with rider recommendations', async () => {
      // Select manual assignment (Requirement 1.3)
      await page.click('[data-testid="assignment-type-manual"]');
      
      // Verify rider recommendations appear (Requirement 2.2)
      await expect(page.locator('[data-testid="rider-recommendations"]')).toBeVisible();
      await page.waitForSelector('[data-testid="rider-recommendation-item"]');
      
      // Verify recommendation details
      const firstRider = page.locator('[data-testid="rider-recommendation-item"]').first();
      await expect(firstRider).toContainText('Fast Rider');
      await expect(firstRider).toContainText('95'); // Proximity score
      await expect(firstRider).toContainText('88'); // OTD score
      
      // Select rider (Requirement 2.1)
      await page.click('[data-testid="rider-recommendation-item"]:first-child [data-testid="select-rider"]');
      await expect(page.locator('[data-testid="selected-rider-info"]')).toBeVisible();
    });

    await test.step('Requirements 4.1, 4.2 - Action logging during order creation', async () => {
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

      // Submit order
      await page.click('[data-testid="submit-order"]');
      
      // Verify success
      await expect(page.locator('[data-testid="success-message"]')).toBeVisible();
      
      // Verify actions were logged
      expect(loggedActions.length).toBeGreaterThan(0);
      
      // Verify order creation was logged
      const orderCreateLog = loggedActions.find(log => 
        log.actionType === 'create' && log.resourceType === 'order'
      );
      expect(orderCreateLog).toBeDefined();
      expect(orderCreateLog.userRole).toBe('controller');
      expect(orderCreateLog.details.orderTitle).toBe('Complete System Test Order');
    });

    await test.step('Requirements 3.1, 3.2 - Pickup monitoring integration', async () => {
      // Mock pickup monitoring alert
      await page.route('**/api/orders/pickup-alerts', async route => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([
            {
              orderId: 'ORDER-SYSTEM-001',
              riderName: 'Fast Rider',
              timeOverdue: 25,
              orderTitle: 'Complete System Test Order'
            }
          ])
        });
      });

      // Navigate to monitoring widget
      await page.click('[data-testid="monitoring-tab"]');
      
      // Verify pickup monitoring widget is visible
      await expect(page.locator('[data-testid="pickup-monitoring-widget"]')).toBeVisible();
      
      // Verify alert appears
      await expect(page.locator('[data-testid="pickup-alert-ORDER-SYSTEM-001"]')).toBeVisible();
      await expect(page.locator('[data-testid="pickup-alert-ORDER-SYSTEM-001"]')).toContainText('25 minutes overdue');
    });

    await test.step('Requirements 3.4, 3.5 - Pickup alert actions', async () => {
      // Test reassign action
      await page.click('[data-testid="pickup-alert-ORDER-SYSTEM-001"] [data-testid="reassign-button"]');
      await expect(page.locator('[data-testid="reassign-confirmation"]')).toBeVisible();
      await page.click('[data-testid="cancel-reassign"]'); // Cancel for this test
      
      // Test contact action
      await page.click('[data-testid="pickup-alert-ORDER-SYSTEM-001"] [data-testid="contact-button"]');
      await expect(page.locator('[data-testid="contact-rider-modal"]')).toBeVisible();
      await page.click('[data-testid="close-contact-modal"]');
      
      // Test dismiss action
      await page.click('[data-testid="pickup-alert-ORDER-SYSTEM-001"] [data-testid="dismiss-button"]');
      await expect(page.locator('[data-testid="pickup-alert-ORDER-SYSTEM-001"]')).not.toBeVisible();
    });

    await test.step('Requirements 5.2, 5.3, 5.4 - UI consistency and theme validation', async () => {
      // Check consistent color scheme
      const primaryButton = page.locator('[data-testid="submit-order"]');
      const bgColor = await primaryButton.evaluate(el => 
        window.getComputedStyle(el).backgroundColor
      );
      expect(bgColor).toMatch(/rgb\(59, 130, 246\)|rgb\(37, 99, 235\)/); // Velvoro blue
      
      // Check typography consistency
      const heading = page.locator('h1, h2, h3').first();
      const fontFamily = await heading.evaluate(el => 
        window.getComputedStyle(el).fontFamily
      );
      expect(fontFamily).toContain('Inter');
      
      // Check responsive design
      await page.setViewportSize({ width: 768, height: 1024 });
      await expect(page.locator('[data-testid="mobile-menu-toggle"]')).toBeVisible();
      
      // Reset viewport
      await page.setViewportSize({ width: 1920, height: 1080 });
    });

    await test.step('Performance validation', async () => {
      // Test order creation performance
      const startTime = Date.now();
      
      await page.click('[data-testid="create-order-tab"]');
      await TestHelpers.fillOrderForm(page, {
        title: 'Performance Test Order',
        description: 'Testing performance',
        pickupLocation: 'Perf Pickup',
        deliveryLocation: 'Perf Delivery',
        customerName: 'Perf Customer',
        customerPhone: '+1111111111'
      });
      
      await page.click('[data-testid="submit-order"]');
      await expect(page.locator('[data-testid="success-message"]')).toBeVisible();
      
      const totalTime = Date.now() - startTime;
      expect(totalTime).toBeLessThan(performanceThresholds.orderCreation);
    });
  });

  test('should validate automatic assignment workflow', async ({ page }) => {
    await page.goto('/');
    await TestHelpers.authenticateUser(page, 'controller');
    await TestHelpers.setupCommonMocks(page);
    await page.goto('/dashboard');

    await test.step('Requirements 2.4 - Automatic assignment queuing', async () => {
      await page.click('[data-testid="create-order-tab"]');
      
      await TestHelpers.fillOrderForm(page, {
        title: 'Auto Assignment Test',
        description: 'Testing automatic assignment',
        pickupLocation: 'Auto Pickup Location',
        deliveryLocation: 'Auto Delivery Location',
        customerName: 'Auto Customer',
        customerPhone: '+2222222222'
      });

      // Select automatic assignment
      await page.click('[data-testid="assignment-type-automatic"]');
      
      // Verify no rider selection interface appears
      await expect(page.locator('[data-testid="rider-recommendations"]')).not.toBeVisible();
      
      // Submit order
      await page.click('[data-testid="submit-order"]');
      
      // Verify success and queued status
      await expect(page.locator('[data-testid="success-message"]')).toBeVisible();
      await expect(page.locator('[data-testid="order-status"]')).toContainText('Queued');
    });
  });

  test('should validate role-based access control across all features', async ({ page }) => {
    // Test each role's access to features
    const roleTests = [
      {
        role: 'controller' as keyof typeof testUsers,
        canAccess: ['create-order-tab', 'pickup-monitoring-widget'],
        cannotAccess: ['admin-dashboard', 'all-settings']
      },
      {
        role: 'otl' as keyof typeof testUsers,
        canAccess: ['create-order-tab', 'pickup-timeout-settings'],
        cannotAccess: ['admin-dashboard']
      },
      {
        role: 'regionalManager' as keyof typeof testUsers,
        canAccess: ['action-logs-tab', 'regional-dashboard'],
        cannotAccess: ['create-order-tab', 'all-settings']
      }
    ];

    for (const roleTest of roleTests) {
      await test.step(`Validate ${roleTest.role} access`, async () => {
        await page.goto('/');
        await TestHelpers.authenticateUser(page, roleTest.role);
        await page.goto('/dashboard');

        // Test allowed access
        for (const feature of roleTest.canAccess) {
          const element = page.locator(`[data-testid="${feature}"]`);
          if (await element.count() > 0) {
            await expect(element).toBeVisible();
          }
        }

        // Test restricted access
        for (const feature of roleTest.cannotAccess) {
          await expect(page.locator(`[data-testid="${feature}"]`)).not.toBeVisible();
        }
      });
    }
  });

  test('should validate error handling and recovery', async ({ page }) => {
    await page.goto('/');
    await TestHelpers.authenticateUser(page, 'controller');
    await page.goto('/dashboard');

    await test.step('Requirements 1.5, 2.5, 3.5 - Error handling validation', async () => {
      // Test form validation errors
      await page.click('[data-testid="create-order-tab"]');
      await page.click('[data-testid="submit-order"]'); // Submit empty form
      
      // Verify validation errors appear
      await expect(page.locator('[data-testid="title-error"]')).toBeVisible();
      await expect(page.locator('[data-testid="description-error"]')).toBeVisible();
      
      // Test API error handling
      await page.route('**/api/orders', async route => {
        await route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'Server error' })
        });
      });

      await TestHelpers.fillOrderForm(page, {
        title: 'Error Test Order',
        description: 'Testing error handling',
        pickupLocation: 'Error Pickup',
        deliveryLocation: 'Error Delivery',
        customerName: 'Error Customer',
        customerPhone: '+3333333333'
      });

      await page.click('[data-testid="submit-order"]');
      
      // Verify error message appears
      await expect(page.locator('[data-testid="error-message"]')).toBeVisible();
      await expect(page.locator('[data-testid="error-message"]')).toContainText('Server error');
      
      // Verify form remains functional after error
      await expect(page.locator('[data-testid="submit-order"]')).toBeEnabled();
    });
  });

  test('should validate complete action logging audit trail', async ({ page }) => {
    await page.goto('/');
    await TestHelpers.authenticateUser(page, 'centralAdmin');
    await page.goto('/dashboard');

    await test.step('Requirements 4.3, 4.4, 4.5 - Complete audit trail validation', async () => {
      const auditTrail: any[] = [];
      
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

      // Perform multiple actions to create audit trail
      await page.click('[data-testid="create-order-tab"]');
      await page.fill('[data-testid="order-title"]', 'Audit Trail Test');
      await page.click('[data-testid="assignment-type-manual"]');
      await page.click('[data-testid="assignment-type-automatic"]');
      
      // Verify comprehensive logging
      expect(auditTrail.length).toBeGreaterThan(3);
      
      // Verify log structure
      auditTrail.forEach(log => {
        expect(log).toMatchObject({
          userId: expect.any(Number),
          userRole: 'central_admin',
          actionType: expect.any(String),
          resourceType: expect.any(String),
          timestamp: expect.any(String)
        });
      });

      // Test log viewing with proper permissions
      await page.click('[data-testid="action-logs-tab"]');
      await expect(page.locator('[data-testid="action-logs-list"]')).toBeVisible();
    });
  });
});