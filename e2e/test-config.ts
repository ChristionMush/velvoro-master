/**
 * Test Configuration for E2E Tests
 * 
 * This file contains configuration and utilities for end-to-end tests,
 * including mock data, test helpers, and environment setup.
 */

export interface TestUser {
  id: string;
  role: 'rider' | 'controller' | 'otl' | 'regional_manager' | 'central_admin';
  token: string;
  storeId?: string;
  permissions: string[];
}

export const testUsers: Record<string, TestUser> = {
  rider: {
    id: '1',
    role: 'rider',
    token: 'mock-rider-token',
    permissions: ['view_orders', 'update_order_status']
  },
  controller: {
    id: '2',
    role: 'controller',
    token: 'mock-controller-token',
    storeId: '1',
    permissions: ['create_orders', 'assign_orders', 'view_store_orders']
  },
  otl: {
    id: '3',
    role: 'otl',
    token: 'mock-otl-token',
    storeId: '1',
    permissions: ['create_orders', 'assign_orders', 'configure_settings', 'view_store_orders']
  },
  regionalManager: {
    id: '4',
    role: 'regional_manager',
    token: 'mock-regional-token',
    permissions: ['view_all_orders', 'view_reports', 'view_action_logs']
  },
  centralAdmin: {
    id: '5',
    role: 'central_admin',
    token: 'mock-admin-token',
    permissions: ['view_all_orders', 'view_reports', 'view_action_logs', 'manage_users', 'configure_system']
  }
};

export interface MockOrder {
  id: string;
  title: string;
  description: string;
  pickupLocation: string;
  deliveryLocation: string;
  customerName: string;
  customerPhone: string;
  parcelCount: number;
  status: 'pending' | 'assigned' | 'picked_up' | 'delivered';
  assignedRiderId?: number;
  createdBy: number;
  createdAt: string;
}

export const mockOrders: MockOrder[] = [
  {
    id: 'ORDER-001',
    title: 'Test Order 1',
    description: 'First test order',
    pickupLocation: '123 Pickup St',
    deliveryLocation: '456 Delivery Ave',
    customerName: 'John Doe',
    customerPhone: '+1234567890',
    parcelCount: 1,
    status: 'pending',
    createdBy: 2,
    createdAt: new Date().toISOString()
  },
  {
    id: 'ORDER-002',
    title: 'Test Order 2',
    description: 'Second test order',
    pickupLocation: '789 Source Blvd',
    deliveryLocation: '321 Destination Rd',
    customerName: 'Jane Smith',
    customerPhone: '+0987654321',
    parcelCount: 2,
    status: 'assigned',
    assignedRiderId: 1,
    createdBy: 2,
    createdAt: new Date().toISOString()
  }
];

export interface MockRider {
  riderId: number;
  riderName: string;
  proximityScore: number;
  otdScore: number;
  performanceScore: number;
  estimatedArrival: string;
  currentLocation: string;
  isAvailable: boolean;
}

export const mockRiders: MockRider[] = [
  {
    riderId: 1,
    riderName: 'Fast Rider',
    proximityScore: 95,
    otdScore: 88,
    performanceScore: 92,
    estimatedArrival: '15 minutes',
    currentLocation: 'Downtown Area',
    isAvailable: true
  },
  {
    riderId: 2,
    riderName: 'Reliable Rider',
    proximityScore: 87,
    otdScore: 95,
    performanceScore: 90,
    estimatedArrival: '18 minutes',
    currentLocation: 'North District',
    isAvailable: true
  },
  {
    riderId: 3,
    riderName: 'Experienced Rider',
    proximityScore: 82,
    otdScore: 92,
    performanceScore: 94,
    estimatedArrival: '22 minutes',
    currentLocation: 'South Area',
    isAvailable: false
  }
];

export interface MockActionLog {
  id: number;
  userId: number;
  userRole: string;
  actionType: string;
  resourceType: string;
  resourceId: string;
  details: Record<string, any>;
  timestamp: string;
}

export const mockActionLogs: MockActionLog[] = [
  {
    id: 1,
    userId: 2,
    userRole: 'controller',
    actionType: 'create',
    resourceType: 'order',
    resourceId: 'ORDER-001',
    details: { orderTitle: 'Test Order 1' },
    timestamp: new Date().toISOString()
  },
  {
    id: 2,
    userId: 2,
    userRole: 'controller',
    actionType: 'assign',
    resourceType: 'order',
    resourceId: 'ORDER-002',
    details: { riderId: 1, riderName: 'Fast Rider' },
    timestamp: new Date().toISOString()
  }
];

export interface PickupAlert {
  orderId: string;
  riderName: string;
  timeOverdue: number;
  orderTitle: string;
  priority: 'low' | 'medium' | 'high';
}

export const mockPickupAlerts: PickupAlert[] = [
  {
    orderId: 'ORDER-003',
    riderName: 'Delayed Rider',
    timeOverdue: 25,
    orderTitle: 'Overdue Test Order',
    priority: 'medium'
  },
  {
    orderId: 'ORDER-004',
    riderName: 'Late Rider',
    timeOverdue: 45,
    orderTitle: 'Critical Delay Order',
    priority: 'high'
  }
];

/**
 * Test helper functions
 */
export class TestHelpers {
  /**
   * Authenticate a user for testing
   */
  static async authenticateUser(page: any, userType: keyof typeof testUsers) {
    const user = testUsers[userType];
    
    await page.evaluate((userData) => {
      localStorage.setItem('auth_token', userData.token);
      localStorage.setItem('user_role', userData.role);
      localStorage.setItem('user_id', userData.id);
      if (userData.storeId) {
        localStorage.setItem('store_id', userData.storeId);
      }
    }, user);
  }

  /**
   * Mock API responses for common endpoints
   */
  static async setupCommonMocks(page: any) {
    // Mock orders endpoint
    await page.route('**/api/orders', async (route: any) => {
      const method = route.request().method();
      
      if (method === 'GET') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(mockOrders)
        });
      } else if (method === 'POST') {
        const postData = route.request().postDataJSON();
        const newOrder = {
          ...postData,
          id: `ORDER-${Date.now()}`,
          status: 'pending',
          createdAt: new Date().toISOString()
        };
        
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true, order: newOrder })
        });
      }
    });

    // Mock rider recommendations
    await page.route('**/api/riders/recommendations', async (route: any) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockRiders.filter(rider => rider.isAvailable))
      });
    });

    // Mock action logs
    await page.route('**/api/logs/actions', async (route: any) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockActionLogs)
      });
    });

    // Mock pickup alerts
    await page.route('**/api/orders/pickup-alerts', async (route: any) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockPickupAlerts)
      });
    });

    // Mock action logging
    await page.route('**/api/logs/action', async (route: any) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true })
      });
    });
  }

  /**
   * Wait for element with custom timeout
   */
  static async waitForElement(page: any, selector: string, timeout = 5000) {
    return await page.waitForSelector(selector, { timeout });
  }

  /**
   * Fill form with order data
   */
  static async fillOrderForm(page: any, orderData: Partial<MockOrder>) {
    if (orderData.title) {
      await page.fill('[data-testid="order-title"]', orderData.title);
    }
    if (orderData.description) {
      await page.fill('[data-testid="order-description"]', orderData.description);
    }
    if (orderData.pickupLocation) {
      await page.fill('[data-testid="pickup-location"]', orderData.pickupLocation);
    }
    if (orderData.deliveryLocation) {
      await page.fill('[data-testid="delivery-location"]', orderData.deliveryLocation);
    }
    if (orderData.customerName) {
      await page.fill('[data-testid="customer-name"]', orderData.customerName);
    }
    if (orderData.customerPhone) {
      await page.fill('[data-testid="customer-phone"]', orderData.customerPhone);
    }
    if (orderData.parcelCount) {
      await page.fill('[data-testid="parcel-count"]', orderData.parcelCount.toString());
    }
  }

  /**
   * Verify order appears in list
   */
  static async verifyOrderInList(page: any, orderId: string) {
    await page.waitForSelector(`[data-testid="order-${orderId}"]`);
    return await page.locator(`[data-testid="order-${orderId}"]`).isVisible();
  }

  /**
   * Take screenshot for debugging
   */
  static async takeScreenshot(page: any, name: string) {
    await page.screenshot({ path: `test-results/${name}-${Date.now()}.png` });
  }
}

/**
 * Performance thresholds for testing
 */
export const performanceThresholds = {
  orderCreation: 1000, // 1 second max
  riderRecommendations: 500, // 500ms max
  actionLogging: 100, // 100ms max
  pageLoad: 2000, // 2 seconds max
  apiResponse: 300 // 300ms max for most APIs
};

/**
 * Test data generators
 */
export class TestDataGenerator {
  static generateOrder(overrides: Partial<MockOrder> = {}): MockOrder {
    const timestamp = Date.now();
    return {
      id: `ORDER-${timestamp}`,
      title: `Test Order ${timestamp}`,
      description: `Generated test order ${timestamp}`,
      pickupLocation: `${timestamp} Pickup Street`,
      deliveryLocation: `${timestamp} Delivery Avenue`,
      customerName: `Customer ${timestamp}`,
      customerPhone: `+1${timestamp.toString().slice(-10)}`,
      parcelCount: Math.floor(Math.random() * 5) + 1,
      status: 'pending',
      createdBy: 2,
      createdAt: new Date().toISOString(),
      ...overrides
    };
  }

  static generateActionLog(overrides: Partial<MockActionLog> = {}): MockActionLog {
    const timestamp = Date.now();
    return {
      id: timestamp,
      userId: 2,
      userRole: 'controller',
      actionType: 'create',
      resourceType: 'order',
      resourceId: `ORDER-${timestamp}`,
      details: { test: true },
      timestamp: new Date().toISOString(),
      ...overrides
    };
  }
}