// Mock dependencies first
const mockQuery = jest.fn();
const mockTransaction = jest.fn();
const mockVerifyToken = jest.fn();
const mockLogAction = jest.fn();

jest.mock('../../../../lib/database', () => ({
  query: mockQuery,
  transaction: mockTransaction,
}));

jest.mock('../../../../lib/auth', () => ({
  verifyToken: mockVerifyToken,
}));

jest.mock('../../../../lib/action-logging', () => ({
  logAction: mockLogAction,
}));

import { NextRequest } from 'next/server';
import { GET, PUT } from '../pickup-timeout/route';

describe('/api/settings/pickup-timeout', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('GET', () => {
    it('should return timeout settings for authorized user', async () => {
      const mockUser = { id: 1, role: 'otl', storeId: 1 };
      const mockSettings = [
        {
          id: 1,
          store_id: 1,
          setting_key: 'pickup_timeout_minutes',
          setting_value: '20',
          updated_by: 1,
          updated_at: '2024-01-01T00:00:00Z',
          store_name: 'Store 1',
          updated_by_name: 'Admin User'
        }
      ];

      mockVerifyToken.mockResolvedValue(mockUser);
      mockQuery.mockResolvedValue({ rows: mockSettings });

      const request = new NextRequest('http://localhost/api/settings/pickup-timeout', {
        headers: { authorization: 'Bearer valid-token' }
      });

      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.data.timeoutSettings).toEqual(mockSettings);
    });

    it('should return 401 for missing token', async () => {
      const request = new NextRequest('http://localhost/api/settings/pickup-timeout');

      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(401);
      expect(data.error).toBe('Unauthorized');
    });

    it('should return 403 for insufficient permissions', async () => {
      const mockUser = { id: 1, role: 'controller', storeId: 1 };
      mockVerifyToken.mockResolvedValue(mockUser);

      const request = new NextRequest('http://localhost/api/settings/pickup-timeout', {
        headers: { authorization: 'Bearer valid-token' }
      });

      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(403);
      expect(data.error).toBe('Insufficient permissions');
    });

    it('should filter by store ID for OTL users', async () => {
      const mockUser = { id: 1, role: 'otl', storeId: 1 };
      const mockSettings = [
        {
          id: 1,
          store_id: 1,
          setting_key: 'pickup_timeout_minutes',
          setting_value: '20',
          updated_by: 1,
          updated_at: '2024-01-01T00:00:00Z',
          store_name: 'Store 1',
          updated_by_name: 'Admin User'
        }
      ];

      mockVerifyToken.mockResolvedValue(mockUser);
      mockQuery.mockResolvedValue({ rows: mockSettings });

      const request = new NextRequest('http://localhost/api/settings/pickup-timeout', {
        headers: { authorization: 'Bearer valid-token' }
      });

      const response = await GET(request);

      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('AND ss.store_id = $2'),
        expect.arrayContaining([1])
      );
    });
  });

  describe('PUT', () => {
    it('should update timeout setting successfully', async () => {
      const mockUser = { id: 1, role: 'otl', storeId: 1 };
      const mockStore = { id: 1, name: 'Store 1' };
      const mockUpdatedSetting = {
        id: 1,
        store_id: 1,
        setting_key: 'pickup_timeout_minutes',
        setting_value: '30',
        updated_by: 1,
        updated_at: '2024-01-01T00:00:00Z'
      };

      mockVerifyToken.mockResolvedValue(mockUser);
      mockQuery.mockResolvedValue({ rows: [mockStore] });
      
      const mockClient = {
        query: jest.fn()
          .mockResolvedValueOnce({ rows: [{ setting_value: '20' }] }) // Current value
          .mockResolvedValueOnce({ rows: [mockUpdatedSetting] }) // Upsert result
      };

      mockTransaction.mockImplementation(async (callback) => {
        return await callback(mockClient);
      });

      mockLogAction.mockResolvedValue(undefined);

      const request = new NextRequest('http://localhost/api/settings/pickup-timeout', {
        method: 'PUT',
        headers: { 
          authorization: 'Bearer valid-token',
          'content-type': 'application/json'
        },
        body: JSON.stringify({
          storeId: 1,
          timeoutMinutes: 30
        })
      });

      const response = await PUT(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.data.setting).toEqual(mockUpdatedSetting);
      expect(mockLogAction).toHaveBeenCalledWith({
        userId: 1,
        userRole: 'otl',
        actionType: 'UPDATE_PICKUP_TIMEOUT',
        resourceType: 'store_setting',
        resourceId: '1',
        details: {
          settingKey: 'pickup_timeout_minutes',
          oldValue: '20',
          newValue: '30',
          storeName: 'Store 1'
        }
      });
    });

    it('should return 400 for missing required fields', async () => {
      const mockUser = { id: 1, role: 'otl', storeId: 1 };
      mockVerifyToken.mockResolvedValue(mockUser);

      const request = new NextRequest('http://localhost/api/settings/pickup-timeout', {
        method: 'PUT',
        headers: { 
          authorization: 'Bearer valid-token',
          'content-type': 'application/json'
        },
        body: JSON.stringify({
          storeId: 1
          // Missing timeoutMinutes
        })
      });

      const response = await PUT(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe('Store ID and timeout minutes are required');
      expect(data.errors).toContainEqual({
        field: 'timeoutMinutes',
        message: 'Timeout minutes is required',
        code: 'REQUIRED'
      });
    });

    it('should return 400 for invalid timeout range', async () => {
      const mockUser = { id: 1, role: 'otl', storeId: 1 };
      mockVerifyToken.mockResolvedValue(mockUser);

      const request = new NextRequest('http://localhost/api/settings/pickup-timeout', {
        method: 'PUT',
        headers: { 
          authorization: 'Bearer valid-token',
          'content-type': 'application/json'
        },
        body: JSON.stringify({
          storeId: 1,
          timeoutMinutes: 3 // Below minimum
        })
      });

      const response = await PUT(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe('Timeout must be between 5 and 120 minutes');
    });

    it('should return 403 for OTL accessing different store', async () => {
      const mockUser = { id: 1, role: 'otl', storeId: 1 };
      mockVerifyToken.mockResolvedValue(mockUser);

      const request = new NextRequest('http://localhost/api/settings/pickup-timeout', {
        method: 'PUT',
        headers: { 
          authorization: 'Bearer valid-token',
          'content-type': 'application/json'
        },
        body: JSON.stringify({
          storeId: 2, // Different store
          timeoutMinutes: 30
        })
      });

      const response = await PUT(request);
      const data = await response.json();

      expect(response.status).toBe(403);
      expect(data.error).toBe('Access denied');
    });

    it('should return 404 for non-existent store', async () => {
      const mockUser = { id: 1, role: 'admin' };
      mockVerifyToken.mockResolvedValue(mockUser);
      mockQuery.mockResolvedValue({ rows: [] }); // Store not found

      const request = new NextRequest('http://localhost/api/settings/pickup-timeout', {
        method: 'PUT',
        headers: { 
          authorization: 'Bearer valid-token',
          'content-type': 'application/json'
        },
        body: JSON.stringify({
          storeId: 999,
          timeoutMinutes: 30
        })
      });

      const response = await PUT(request);
      const data = await response.json();

      expect(response.status).toBe(404);
      expect(data.error).toBe('Store not found');
    });

    it('should return 403 for insufficient permissions', async () => {
      const mockUser = { id: 1, role: 'controller', storeId: 1 };
      mockVerifyToken.mockResolvedValue(mockUser);

      const request = new NextRequest('http://localhost/api/settings/pickup-timeout', {
        method: 'PUT',
        headers: { 
          authorization: 'Bearer valid-token',
          'content-type': 'application/json'
        },
        body: JSON.stringify({
          storeId: 1,
          timeoutMinutes: 30
        })
      });

      const response = await PUT(request);
      const data = await response.json();

      expect(response.status).toBe(403);
      expect(data.error).toBe('Insufficient permissions');
    });
  });
});