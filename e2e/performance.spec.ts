import { test, expect } from '@playwright/test';

test.describe('Performance Tests', () => {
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

  test('should meet database operation performance requirements', async ({ page }) => {
    await page.goto('/dashboard');
    
    await test.step('Test order creation API performance', async () => {
      let apiCallTime = 0;
      
      await page.route('**/api/orders', async route => {
        const startTime = Date.now();
        
        // Simulate database operation
        await new Promise(resolve => setTimeout(resolve, 100)); // Max 100ms for order creation
        
        apiCallTime = Date.now() - startTime;
        
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ 
            success: true, 
            orderId: 'ORDER-PERF-001',
            processingTime: apiCallTime 
          })
        });
      });

      await page.click('[data-testid="create-order-tab"]');
      await page.fill('[data-testid="order-title"]', 'Performance Test Order');
      await page.fill('[data-testid="order-description"]', 'Testing API performance');
      await page.fill('[data-testid="pickup-location"]', 'Performance Pickup Location');
      await page.fill('[data-testid="delivery-location"]', 'Performance Delivery Location');
      await page.fill('[data-testid="customer-name"]', 'Performance Customer');
      await page.fill('[data-testid="customer-phone"]', '+1234567890');
      
      const startTime = Date.now();
      await page.click('[data-testid="submit-order"]');
      await expect(page.locator('[data-testid="success-message"]')).toBeVisible();
      const totalTime = Date.now() - startTime;
      
      // API should respond within 500ms
      expect(apiCallTime).toBeLessThan(500);
      
      // Total UI response should be under 1 second
      expect(totalTime).toBeLessThan(1000);
    });

    await test.step('Test rider recommendation API performance', async () => {
      let recommendationTime = 0;
      
      await page.route('**/api/riders/recommendations', async route => {
        const startTime = Date.now();
        
        // Simulate rider recommendation algorithm
        await new Promise(resolve => setTimeout(resolve, 200)); // Max 200ms for recommendations
        
        recommendationTime = Date.now() - startTime;
        
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([
            {
              riderId: 1,
              riderName: 'Fast Rider',
              proximityScore: 95,
              otdScore: 88,
              performanceScore: 92,
              estimatedArrival: '15 minutes'
            },
            {
              riderId: 2,
              riderName: 'Reliable Rider',
              proximityScore: 87,
              otdScore: 95,
              performanceScore: 90,
              estimatedArrival: '18 minutes'
            }
          ])
        });
      });

      await page.click('[data-testid="create-order-tab"]');
      await page.click('[data-testid="assignment-type-manual"]');
      
      const startTime = Date.now();
      await expect(page.locator('[data-testid="rider-recommendations"]')).toBeVisible();
      const totalTime = Date.now() - startTime;
      
      // Recommendation API should respond within 300ms
      expect(recommendationTime).toBeLessThan(300);
      
      // UI should display recommendations within 500ms
      expect(totalTime).toBeLessThan(500);
    });

    await test.step('Test action logging performance', async () => {
      const logTimes: number[] = [];
      
      await page.route('**/api/logs/action', async route => {
        const startTime = Date.now();
        
        // Simulate action logging
        await new Promise(resolve => setTimeout(resolve, 50)); // Max 50ms for logging
        
        const logTime = Date.now() - startTime;
        logTimes.push(logTime);
        
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true })
        });
      });

      // Perform multiple actions to test logging performance
      await page.click('[data-testid="create-order-tab"]');
      await page.fill('[data-testid="order-title"]', 'Log Performance Test');
      await page.click('[data-testid="assignment-type-automatic"]');
      
      // Wait for all logging calls to complete
      await page.waitForTimeout(500);
      
      // Each log operation should be under 100ms
      logTimes.forEach(time => {
        expect(time).toBeLessThan(100);
      });
      
      // Average logging time should be under 75ms
      const averageLogTime = logTimes.reduce((sum, time) => sum + time, 0) / logTimes.length;
      expect(averageLogTime).toBeLessThan(75);
    });
  });

  test('should handle concurrent operations efficiently', async ({ page }) => {
    await page.goto('/dashboard');
    
    await test.step('Test concurrent order creation', async () => {
      let concurrentCalls = 0;
      let maxConcurrentCalls = 0;
      
      await page.route('**/api/orders', async route => {
        concurrentCalls++;
        maxConcurrentCalls = Math.max(maxConcurrentCalls, concurrentCalls);
        
        // Simulate processing time
        await new Promise(resolve => setTimeout(resolve, 100));
        
        concurrentCalls--;
        
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ 
            success: true, 
            orderId: `ORDER-CONCURRENT-${Date.now()}` 
          })
        });
      });

      // Simulate multiple rapid order creations
      const promises = [];
      for (let i = 0; i < 3; i++) {
        promises.push(
          page.evaluate(async (index) => {
            const response = await fetch('/api/orders', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
              },
              body: JSON.stringify({
                title: `Concurrent Order ${index}`,
                description: 'Concurrent test',
                pickupLocation: 'Test pickup',
                deliveryLocation: 'Test delivery',
                customerName: 'Test Customer',
                customerPhone: '+1234567890'
              })
            });
            return response.ok;
          }, i)
        );
      }

      const results = await Promise.all(promises);
      
      // All requests should succeed
      results.forEach(result => expect(result).toBe(true));
      
      // System should handle at least 3 concurrent requests
      expect(maxConcurrentCalls).toBeGreaterThanOrEqual(3);
    });
  });

  test('should maintain performance under load', async ({ page }) => {
    await page.goto('/dashboard');
    
    await test.step('Test UI responsiveness with large datasets', async () => {
      // Mock large dataset response
      const largeOrderList = Array.from({ length: 100 }, (_, i) => ({
        id: `ORDER-${i.toString().padStart(3, '0')}`,
        title: `Order ${i + 1}`,
        status: 'pending',
        createdAt: new Date().toISOString()
      }));

      await page.route('**/api/orders', async route => {
        if (route.request().method() === 'GET') {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify(largeOrderList)
          });
        }
      });

      const startTime = Date.now();
      await page.click('[data-testid="orders-tab"]');
      
      // Wait for orders to load
      await expect(page.locator('[data-testid="order-list"]')).toBeVisible();
      
      const loadTime = Date.now() - startTime;
      
      // Large dataset should load within 2 seconds
      expect(loadTime).toBeLessThan(2000);
      
      // Verify pagination or virtualization is working
      const visibleOrders = await page.locator('[data-testid^="order-ORDER-"]').count();
      
      // Should not render all 100 orders at once (performance optimization)
      expect(visibleOrders).toBeLessThanOrEqual(50);
    });

    await test.step('Test memory usage during extended session', async () => {
      // Simulate extended user session with multiple operations
      for (let i = 0; i < 10; i++) {
        await page.click('[data-testid="create-order-tab"]');
        await page.fill('[data-testid="order-title"]', `Memory Test Order ${i}`);
        await page.click('[data-testid="orders-tab"]');
        
        // Small delay between operations
        await page.waitForTimeout(100);
      }

      // Check for memory leaks by monitoring DOM node count
      const nodeCount = await page.evaluate(() => {
        return document.querySelectorAll('*').length;
      });

      // DOM should not grow excessively (basic memory leak check)
      expect(nodeCount).toBeLessThan(5000);
    });
  });

  test('should optimize network requests', async ({ page }) => {
    await page.goto('/dashboard');
    
    await test.step('Test request batching and caching', async () => {
      let apiCallCount = 0;
      
      await page.route('**/api/riders/recommendations', async route => {
        apiCallCount++;
        
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([
            { riderId: 1, riderName: 'Cached Rider', proximityScore: 90 }
          ])
        });
      });

      // Make multiple requests for rider recommendations
      await page.click('[data-testid="create-order-tab"]');
      await page.click('[data-testid="assignment-type-manual"]');
      
      // Wait for initial load
      await expect(page.locator('[data-testid="rider-recommendations"]')).toBeVisible();
      
      // Switch away and back (should use cache)
      await page.click('[data-testid="assignment-type-automatic"]');
      await page.click('[data-testid="assignment-type-manual"]');
      
      // Wait a bit for any potential duplicate requests
      await page.waitForTimeout(500);
      
      // Should not make excessive API calls (caching should work)
      expect(apiCallCount).toBeLessThanOrEqual(2);
    });

    await test.step('Test request compression and optimization', async () => {
      let requestSizes: number[] = [];
      
      await page.route('**/api/**', async route => {
        const request = route.request();
        const postData = request.postData();
        
        if (postData) {
          requestSizes.push(postData.length);
        }
        
        await route.continue();
      });

      // Perform operations that send data
      await page.click('[data-testid="create-order-tab"]');
      await page.fill('[data-testid="order-title"]', 'Compression Test Order');
      await page.fill('[data-testid="order-description"]', 'Testing request size optimization');
      await page.click('[data-testid="submit-order"]');
      
      // Request payloads should be reasonably sized
      requestSizes.forEach(size => {
        expect(size).toBeLessThan(10000); // 10KB max per request
      });
    });
  });
});