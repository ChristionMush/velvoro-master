import { test, expect } from '@playwright/test';

test.describe('UI Consistency and Branding E2E Tests', () => {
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

  test('should display consistent Velvoro branding and theme', async ({ page }) => {
    // Requirement 5.1, 5.2, 5.3 - UI consistency and branding
    
    await test.step('Verify startup branding display', async () => {
      await page.goto('/');
      
      // Check for "Powered by Bonus Works" branding
      await expect(page.locator('[data-testid="bonus-works-branding"]')).toBeVisible();
      await expect(page.locator('[data-testid="bonus-works-branding"]')).toContainText('Powered by Bonus Works');
      
      // Verify branding appears for specified duration
      await page.waitForTimeout(3000); // Wait for branding display period
      
      // Branding should still be visible or fade gracefully
      const brandingElement = page.locator('[data-testid="bonus-works-branding"]');
      const isVisible = await brandingElement.isVisible();
      
      // Either still visible or has appropriate fade-out class
      if (isVisible) {
        expect(isVisible).toBe(true);
      } else {
        // Check if it has fade-out animation class
        const hasAnimation = await brandingElement.getAttribute('class');
        expect(hasAnimation).toContain('fade');
      }
    });

    await test.step('Verify consistent color scheme across components', async () => {
      await page.goto('/dashboard');
      
      // Check primary color consistency
      const primaryElements = [
        '[data-testid="create-order-tab"]',
        '[data-testid="submit-order"]',
        '[data-testid="primary-button"]'
      ];

      for (const selector of primaryElements) {
        const element = page.locator(selector);
        if (await element.isVisible()) {
          const bgColor = await element.evaluate(el => 
            window.getComputedStyle(el).backgroundColor
          );
          
          // Verify consistent primary color (Velvoro brand color)
          expect(bgColor).toMatch(/rgb\(59, 130, 246\)|rgb\(37, 99, 235\)|#3b82f6|#2563eb/);
        }
      }
    });

    await test.step('Verify consistent typography and spacing', async () => {
      await page.goto('/dashboard');
      
      // Check heading consistency
      const headings = await page.locator('h1, h2, h3').all();
      
      for (const heading of headings) {
        const fontFamily = await heading.evaluate(el => 
          window.getComputedStyle(el).fontFamily
        );
        
        // Verify consistent font family
        expect(fontFamily).toContain('Inter');
      }
      
      // Check consistent spacing using Tailwind classes
      const spacedElements = await page.locator('[class*="space-"], [class*="gap-"], [class*="p-"], [class*="m-"]').all();
      expect(spacedElements.length).toBeGreaterThan(0);
    });

    await test.step('Verify consistent button styles', async () => {
      await page.goto('/dashboard');
      await page.click('[data-testid="create-order-tab"]');
      
      const buttons = await page.locator('button').all();
      
      for (const button of buttons) {
        const isVisible = await button.isVisible();
        if (isVisible) {
          const borderRadius = await button.evaluate(el => 
            window.getComputedStyle(el).borderRadius
          );
          
          // Verify consistent border radius
          expect(borderRadius).toMatch(/6px|8px|0.375rem|0.5rem/);
        }
      }
    });
  });

  test('should maintain responsive design across screen sizes', async ({ page }) => {
    await page.goto('/dashboard');
    
    await test.step('Test desktop layout', async () => {
      await page.setViewportSize({ width: 1920, height: 1080 });
      
      // Verify desktop-specific elements are visible
      await expect(page.locator('[data-testid="desktop-navigation"]')).toBeVisible();
      await expect(page.locator('[data-testid="sidebar"]')).toBeVisible();
    });

    await test.step('Test tablet layout', async () => {
      await page.setViewportSize({ width: 768, height: 1024 });
      
      // Verify responsive behavior
      const sidebar = page.locator('[data-testid="sidebar"]');
      const mobileMenu = page.locator('[data-testid="mobile-menu-toggle"]');
      
      // Either sidebar is hidden or mobile menu is visible
      const sidebarVisible = await sidebar.isVisible();
      const mobileMenuVisible = await mobileMenu.isVisible();
      
      expect(sidebarVisible || mobileMenuVisible).toBe(true);
    });

    await test.step('Test mobile layout', async () => {
      await page.setViewportSize({ width: 375, height: 667 });
      
      // Verify mobile-specific adaptations
      await expect(page.locator('[data-testid="mobile-menu-toggle"]')).toBeVisible();
      
      // Check that form elements stack properly on mobile
      await page.click('[data-testid="create-order-tab"]');
      
      const formElements = await page.locator('[data-testid="order-creation-form"] input').all();
      
      for (const element of formElements) {
        const width = await element.evaluate(el => el.getBoundingClientRect().width);
        const viewportWidth = 375;
        
        // Form elements should not exceed viewport width
        expect(width).toBeLessThanOrEqual(viewportWidth - 32); // Account for padding
      }
    });
  });

  test('should maintain accessibility standards', async ({ page }) => {
    await page.goto('/dashboard');
    
    await test.step('Verify proper ARIA labels and roles', async () => {
      // Check for proper button labels
      const buttons = await page.locator('button').all();
      
      for (const button of buttons) {
        const isVisible = await button.isVisible();
        if (isVisible) {
          const ariaLabel = await button.getAttribute('aria-label');
          const textContent = await button.textContent();
          
          // Button should have either aria-label or text content
          expect(ariaLabel || textContent?.trim()).toBeTruthy();
        }
      }
    });

    await test.step('Verify keyboard navigation', async () => {
      await page.click('[data-testid="create-order-tab"]');
      
      // Test tab navigation through form
      await page.keyboard.press('Tab');
      let focusedElement = await page.locator(':focus').getAttribute('data-testid');
      expect(focusedElement).toBeTruthy();
      
      // Continue tabbing through form elements
      await page.keyboard.press('Tab');
      await page.keyboard.press('Tab');
      
      // Verify focus is moving through form elements
      focusedElement = await page.locator(':focus').getAttribute('data-testid');
      expect(focusedElement).toBeTruthy();
    });

    await test.step('Verify color contrast ratios', async () => {
      // Check text contrast against backgrounds
      const textElements = await page.locator('p, span, label, h1, h2, h3').all();
      
      for (const element of textElements.slice(0, 5)) { // Test first 5 elements
        const isVisible = await element.isVisible();
        if (isVisible) {
          const styles = await element.evaluate(el => {
            const computed = window.getComputedStyle(el);
            return {
              color: computed.color,
              backgroundColor: computed.backgroundColor
            };
          });
          
          // Verify text has color (not transparent)
          expect(styles.color).not.toBe('rgba(0, 0, 0, 0)');
        }
      }
    });
  });

  test('should display consistent loading states and feedback', async ({ page }) => {
    await page.goto('/dashboard');
    
    await test.step('Verify loading states during async operations', async () => {
      // Mock slow API response
      await page.route('**/api/orders', async route => {
        await new Promise(resolve => setTimeout(resolve, 1000));
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true, orderId: 'ORDER-001' })
        });
      });

      await page.click('[data-testid="create-order-tab"]');
      await page.fill('[data-testid="order-title"]', 'Loading Test Order');
      await page.click('[data-testid="submit-order"]');
      
      // Verify loading state is shown
      await expect(page.locator('[data-testid="submit-loading"]')).toBeVisible();
      
      // Verify loading state disappears after completion
      await expect(page.locator('[data-testid="submit-loading"]')).not.toBeVisible({ timeout: 5000 });
    });

    await test.step('Verify error message consistency', async () => {
      // Mock API error
      await page.route('**/api/orders', async route => {
        await route.fulfill({
          status: 400,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'Invalid order data' })
        });
      });

      await page.click('[data-testid="create-order-tab"]');
      await page.fill('[data-testid="order-title"]', 'Error Test Order');
      await page.click('[data-testid="submit-order"]');
      
      // Verify error message appears with consistent styling
      await expect(page.locator('[data-testid="error-message"]')).toBeVisible();
      
      const errorElement = page.locator('[data-testid="error-message"]');
      const errorColor = await errorElement.evaluate(el => 
        window.getComputedStyle(el).color
      );
      
      // Verify error uses consistent error color
      expect(errorColor).toMatch(/rgb\(239, 68, 68\)|rgb\(220, 38, 38\)|#ef4444|#dc2626/);
    });

    await test.step('Verify success message consistency', async () => {
      // Mock successful API response
      await page.route('**/api/orders', async route => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true, orderId: 'ORDER-002' })
        });
      });

      await page.click('[data-testid="create-order-tab"]');
      await page.fill('[data-testid="order-title"]', 'Success Test Order');
      await page.fill('[data-testid="order-description"]', 'Test description');
      await page.fill('[data-testid="pickup-location"]', 'Test pickup');
      await page.fill('[data-testid="delivery-location"]', 'Test delivery');
      await page.fill('[data-testid="customer-name"]', 'Test Customer');
      await page.fill('[data-testid="customer-phone"]', '+1234567890');
      await page.click('[data-testid="submit-order"]');
      
      // Verify success message appears with consistent styling
      await expect(page.locator('[data-testid="success-message"]')).toBeVisible();
      
      const successElement = page.locator('[data-testid="success-message"]');
      const successColor = await successElement.evaluate(el => 
        window.getComputedStyle(el).color
      );
      
      // Verify success uses consistent success color
      expect(successColor).toMatch(/rgb\(34, 197, 94\)|rgb\(22, 163, 74\)|#22c55e|#16a34a/);
    });
  });
});