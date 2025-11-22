import { test, expect } from '@playwright/test'

test.describe('Controller Dashboard Responsive Design', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/dashboard/controller')
    await page.waitForLoadState('networkidle')
  })

  test('should display mobile-optimized navigation on small screens', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 })
    
    // Check that mobile text is visible and desktop text is hidden
    const mobileText = page.locator('.nav-tab-text-mobile').first()
    const desktopText = page.locator('.nav-tab-text-desktop').first()
    
    await expect(mobileText).toBeVisible()
    await expect(desktopText).toBeHidden()
    
    // Verify touch targets are adequate (minimum 44px)
    const navTabs = page.locator('.nav-tab-enhanced')
    const firstTab = navTabs.first()
    const boundingBox = await firstTab.boundingBox()
    
    expect(boundingBox?.height).toBeGreaterThanOrEqual(44)
  })

  test('should display desktop navigation on large screens', async ({ page }) => {
    // Set desktop viewport
    await page.setViewportSize({ width: 1920, height: 1080 })
    
    // Check that desktop text is visible and mobile text is hidden
    const mobileText = page.locator('.nav-tab-text-mobile').first()
    const desktopText = page.locator('.nav-tab-text-desktop').first()
    
    await expect(desktopText).toBeVisible()
    await expect(mobileText).toBeHidden()
  })

  test('should show collapsible sidebar on mobile in live tracking', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 })
    
    // Navigate to live tracking tab
    await page.click('[data-value="tracking"]')
    
    // Sidebar should be hidden initially on mobile
    const mobileSidebar = page.locator('.sidebar-panel')
    await expect(mobileSidebar).not.toHaveClass(/open/)
    
    // Click the mobile sidebar toggle button
    const toggleButton = page.locator('button[aria-label="Toggle order management panel"]')
    await expect(toggleButton).toBeVisible()
    await toggleButton.click()
    
    // Sidebar should now be open
    await expect(mobileSidebar).toHaveClass(/open/)
    
    // Overlay should be visible
    const overlay = page.locator('.sidebar-overlay')
    await expect(overlay).toHaveClass(/opacity-100/)
  })

  test('should close mobile sidebar when clicking overlay', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 })
    
    // Navigate to live tracking tab
    await page.click('[data-value="tracking"]')
    
    // Open sidebar
    await page.click('button[aria-label="Toggle order management panel"]')
    
    // Click overlay to close
    await page.click('.sidebar-overlay')
    
    // Sidebar should be closed
    const mobileSidebar = page.locator('.sidebar-panel')
    await expect(mobileSidebar).not.toHaveClass(/open/)
  })

  test('should close mobile sidebar with Escape key', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 })
    
    // Navigate to live tracking tab
    await page.click('[data-value="tracking"]')
    
    // Open sidebar
    await page.click('button[aria-label="Toggle order management panel"]')
    
    // Press Escape key
    await page.keyboard.press('Escape')
    
    // Sidebar should be closed
    const mobileSidebar = page.locator('.sidebar-panel')
    await expect(mobileSidebar).not.toHaveClass(/open/)
  })

  test('should handle orientation changes gracefully', async ({ page }) => {
    // Start in portrait mobile
    await page.setViewportSize({ width: 375, height: 667 })
    
    // Navigate to live tracking tab
    await page.click('[data-value="tracking"]')
    
    // Open sidebar
    await page.click('button[aria-label="Toggle order management panel"]')
    
    // Change to landscape
    await page.setViewportSize({ width: 667, height: 375 })
    
    // Wait for orientation change handling
    await page.waitForTimeout(500)
    
    // Sidebar should be closed after orientation change
    const mobileSidebar = page.locator('.sidebar-panel')
    await expect(mobileSidebar).not.toHaveClass(/open/)
  })

  test('should display stats grid responsively', async ({ page }) => {
    // Test mobile layout (2 columns)
    await page.setViewportSize({ width: 375, height: 667 })
    
    const statsGrid = page.locator('.grid').first()
    await expect(statsGrid).toHaveClass(/grid-cols-2/)
    
    // Test desktop layout (4 columns)
    await page.setViewportSize({ width: 1920, height: 1080 })
    await expect(statsGrid).toHaveClass(/lg:grid-cols-4/)
  })

  test('should maintain accessibility on mobile', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 })
    
    // Navigate to live tracking tab
    await page.click('[data-value="tracking"]')
    
    // Check that interactive elements have proper ARIA labels
    const toggleButton = page.locator('button[aria-label="Toggle order management panel"]')
    await expect(toggleButton).toHaveAttribute('aria-label')
    
    // Open sidebar and check order items
    await toggleButton.click()
    
    const orderItems = page.locator('[role="button"][aria-label*="Select order"]')
    const firstOrderItem = orderItems.first()
    
    // Should be focusable
    await firstOrderItem.focus()
    await expect(firstOrderItem).toBeFocused()
    
    // Should respond to keyboard navigation
    await page.keyboard.press('Enter')
    
    // Sidebar should close after selection
    const mobileSidebar = page.locator('.sidebar-panel')
    await expect(mobileSidebar).not.toHaveClass(/open/)
  })

  test('should handle window resize events', async ({ page }) => {
    // Start with mobile viewport and open sidebar
    await page.setViewportSize({ width: 375, height: 667 })
    await page.click('[data-value="tracking"]')
    await page.click('button[aria-label="Toggle order management panel"]')
    
    // Verify sidebar is open
    const mobileSidebar = page.locator('.sidebar-panel')
    await expect(mobileSidebar).toHaveClass(/open/)
    
    // Resize to desktop
    await page.setViewportSize({ width: 1920, height: 1080 })
    
    // Wait for resize handler
    await page.waitForTimeout(500)
    
    // Sidebar should be closed on desktop
    await expect(mobileSidebar).not.toHaveClass(/open/)
  })

  test('should prevent body scroll when mobile sidebar is open', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 })
    
    // Navigate to live tracking tab
    await page.click('[data-value="tracking"]')
    
    // Check initial body overflow
    let bodyOverflow = await page.evaluate(() => document.body.style.overflow)
    expect(bodyOverflow).toBe('unset')
    
    // Open sidebar
    await page.click('button[aria-label="Toggle order management panel"]')
    
    // Body overflow should be hidden
    bodyOverflow = await page.evaluate(() => document.body.style.overflow)
    expect(bodyOverflow).toBe('hidden')
    
    // Close sidebar
    await page.keyboard.press('Escape')
    
    // Body overflow should be restored
    bodyOverflow = await page.evaluate(() => document.body.style.overflow)
    expect(bodyOverflow).toBe('unset')
  })
})