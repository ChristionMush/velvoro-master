import { test, expect } from '@playwright/test';

test.describe('Order Creation Workflow E2E Tests', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to the application
    await page.goto('/');
    
    // Mock authentication - simulate controller login
    await page.evaluate(() => {
      localStorage.setItem('auth_token', 'mock-controller-token');
      localStorage.setItem('user_role', 'controller');
      localStorage.setItem('user_id', '1');
      localStorage.setItem('store_id', '1');
    });
    
    // Navigate to controller dashboard
    await page.goto('/dashboard');
  });

  test('should complete full order creation workflow with manual assignment', async ({ page }) => {
    // Requirement 1.1, 1.2, 1.3 - Order creation form
    await test.step('Navigate to order creation', async () => {
      await page.click('[data-testid="create-order-tab"]');
      await expect(page.locator('[data-testid="order-creation-form"]')).toBeVisible();
    });

    await test.step('Fill out order form with required fields', async () => {
      await page.fill('[data-testid="order-title"]', 'Test Order E2E');
      await page.fill('[data-testid="order-description"]', 'End-to-end test order description');
      await page.fill('[data-testid="pickup-location"]', '123 Pickup Street, City');
      await page.fill('[data-testid="delivery-location"]', '456 Delivery Avenue, City');
      await page.fill('[data-testid="customer-name"]', 'John Doe');
      await page.fill('[data-testid="customer-phone"]', '+1234567890');
    });

    await test.step('Fill out additional order details', async () => {
      await page.fill('[data-testid="parcel-count"]', '2');
      await page.check('[data-testid="qr-code-visible"]');
      await page.fill('[data-testid="customer-delivery-code"]', 'ABC123');
      await page.selectOption('[data-testid="delivery-alerts"]', ['sms', 'email']);
    });

    // Requirement 2.1, 2.2 - Manual assignment workflow
    await test.step('Select manual assignment', async () => {
      await page.click('[data-testid="assignment-type-manual"]');
      await expect(page.locator('[data-testid="rider-recommendations"]')).toBeVisible();
    });

    await test.step('Select recommended rider', async () => {
      // Wait for rider recommendations to load
      await page.waitForSelector('[data-testid="rider-recommendation-item"]');
      
      // Select the first recommended rider
      await page.click('[data-testid="rider-recommendation-item"]:first-child [data-testid="select-rider"]');
      
      // Verify rider selection
      await expect(page.locator('[data-testid="selected-rider-info"]')).toBeVisible();
    });

    await test.step('Submit order', async () => {
      await page.click('[data-testid="submit-order"]');
      
      // Wait for success message
      await expect(page.locator('[data-testid="order-success-message"]')).toBeVisible();
      
      // Verify order appears in order list
      await expect(page.locator('[data-testid="order-list"]')).toContainText('Test Order E2E');
    });
  });

  test('should complete order creation with automatic assignment', async ({ page }) => {
    // Navigate to order creation
    await page.click('[data-testid="create-order-tab"]');
    
    // Fill out basic order information
    await page.fill('[data-testid="order-title"]', 'Auto Assignment Test');
    await page.fill('[data-testid="order-description"]', 'Test automatic assignment');
    await page.fill('[data-testid="pickup-location"]', '789 Auto Street, City');
    await page.fill('[data-testid="delivery-location"]', '321 Queue Avenue, City');
    await page.fill('[data-testid="customer-name"]', 'Jane Smith');
    await page.fill('[data-testid="customer-phone"]', '+0987654321');

    // Requirement 2.4 - Automatic assignment
    await page.click('[data-testid="assignment-type-automatic"]');
    
    // Submit order
    await page.click('[data-testid="submit-order"]');
    
    // Verify success and queued status
    await expect(page.locator('[data-testid="order-success-message"]')).toBeVisible();
    await expect(page.locator('[data-testid="order-status"]')).toContainText('Queued');
  });

  test('should validate required fields and show errors', async ({ page }) => {
    // Requirement 1.5 - Form validation
    await page.click('[data-testid="create-order-tab"]');
    
    // Try to submit empty form
    await page.click('[data-testid="submit-order"]');
    
    // Verify validation errors
    await expect(page.locator('[data-testid="title-error"]')).toBeVisible();
    await expect(page.locator('[data-testid="description-error"]')).toBeVisible();
    await expect(page.locator('[data-testid="pickup-location-error"]')).toBeVisible();
    await expect(page.locator('[data-testid="delivery-location-error"]')).toBeVisible();
    
    // Fill one field and verify error disappears
    await page.fill('[data-testid="order-title"]', 'Valid Title');
    await expect(page.locator('[data-testid="title-error"]')).not.toBeVisible();
  });

  test('should display "Powered by Bonus Works" branding on startup', async ({ page }) => {
    // Requirement 5.1 - Branding display
    await page.goto('/');
    
    // Check for branding element
    await expect(page.locator('[data-testid="bonus-works-branding"]')).toBeVisible();
    await expect(page.locator('[data-testid="bonus-works-branding"]')).toContainText('Powered by Bonus Works');
  });
});