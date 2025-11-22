import { query, transaction } from '@/lib/database';
import { StoreSetting } from '@/lib/types/order';

export interface SettingsFilter {
  storeId?: number;
  settingKey?: string;
  userId?: number;
  userRole?: string;
}

export interface UpdateSettingRequest {
  storeId: number;
  settingKey: string;
  settingValue: string;
  updatedBy: number;
}

export class SettingsService {
  /**
   * Get store settings with optional filtering
   */
  async getSettings(filter: SettingsFilter = {}): Promise<StoreSetting[]> {
    let queryText = `
      SELECT ss.*, s.name as store_name, u.full_name as updated_by_name
      FROM store_settings ss
      JOIN stores s ON ss.store_id = s.id
      LEFT JOIN users u ON ss.updated_by = u.id
      WHERE 1=1
    `;
    const params: any[] = [];

    if (filter.storeId) {
      queryText += ` AND ss.store_id = $${params.length + 1}`;
      params.push(filter.storeId);
    }

    if (filter.settingKey) {
      queryText += ` AND ss.setting_key = $${params.length + 1}`;
      params.push(filter.settingKey);
    }

    // Apply role-based filtering
    if (filter.userRole === 'otl' && filter.userId) {
      // OTL can only see their own store settings
      const userResult = await query('SELECT store_id FROM users WHERE id = $1', [filter.userId]);
      if (userResult.rows.length > 0 && userResult.rows[0].store_id) {
        queryText += ` AND ss.store_id = $${params.length + 1}`;
        params.push(userResult.rows[0].store_id);
      }
    }

    queryText += ` ORDER BY ss.store_id, ss.setting_key`;

    const result = await query(queryText, params);
    return result.rows;
  }

  /**
   * Get pickup timeout settings for stores
   */
  async getPickupTimeoutSettings(filter: SettingsFilter = {}): Promise<StoreSetting[]> {
    return this.getSettings({
      ...filter,
      settingKey: 'pickup_timeout_minutes'
    });
  }

  /**
   * Update or create a store setting
   */
  async updateSetting(request: UpdateSettingRequest): Promise<StoreSetting> {
    const result = await transaction(async (client) => {
      // Verify store exists
      const storeResult = await client.query('SELECT id, name FROM stores WHERE id = $1', [request.storeId]);
      if (storeResult.rows.length === 0) {
        throw new Error('Store not found');
      }

      // Upsert the setting
      const upsertResult = await client.query(`
        INSERT INTO store_settings (store_id, setting_key, setting_value, updated_by, updated_at)
        VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP)
        ON CONFLICT (store_id, setting_key)
        DO UPDATE SET 
          setting_value = EXCLUDED.setting_value,
          updated_by = EXCLUDED.updated_by,
          updated_at = CURRENT_TIMESTAMP
        RETURNING *
      `, [request.storeId, request.settingKey, request.settingValue, request.updatedBy]);

      return upsertResult.rows[0];
    });

    return result;
  }

  /**
   * Update pickup timeout for a store
   */
  async updatePickupTimeout(storeId: number, timeoutMinutes: number, updatedBy: number): Promise<StoreSetting> {
    // Validate timeout range
    if (timeoutMinutes < 5 || timeoutMinutes > 120) {
      throw new Error('Timeout must be between 5 and 120 minutes');
    }

    return this.updateSetting({
      storeId,
      settingKey: 'pickup_timeout_minutes',
      settingValue: timeoutMinutes.toString(),
      updatedBy
    });
  }

  /**
   * Get current pickup timeout for a store (with fallback to default)
   */
  async getPickupTimeout(storeId: number): Promise<number> {
    const result = await query(
      'SELECT setting_value FROM store_settings WHERE store_id = $1 AND setting_key = $2',
      [storeId, 'pickup_timeout_minutes']
    );

    if (result.rows.length > 0) {
      return parseInt(result.rows[0].setting_value);
    }

    // Return default timeout if not set
    return 20;
  }

  /**
   * Initialize default settings for a store
   */
  async initializeStoreDefaults(storeId: number, updatedBy: number): Promise<void> {
    await transaction(async (client) => {
      // Check if pickup timeout already exists
      const existingResult = await client.query(
        'SELECT id FROM store_settings WHERE store_id = $1 AND setting_key = $2',
        [storeId, 'pickup_timeout_minutes']
      );

      if (existingResult.rows.length === 0) {
        // Insert default pickup timeout
        await client.query(`
          INSERT INTO store_settings (store_id, setting_key, setting_value, updated_by, updated_at)
          VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP)
        `, [storeId, 'pickup_timeout_minutes', '20', updatedBy]);
      }
    });
  }

  /**
   * Validate user permissions for settings access
   */
  validatePermissions(userRole: string, userStoreId: number | null, targetStoreId: number): boolean {
    switch (userRole) {
      case 'admin':
      case 'regional':
        return true; // Can access any store
      case 'otl':
        return userStoreId === targetStoreId; // Can only access their own store
      case 'controller':
      case 'rider':
        return false; // No access to settings
      default:
        return false;
    }
  }

  /**
   * Validate setting value based on setting key
   */
  validateSettingValue(settingKey: string, settingValue: string): { isValid: boolean; error?: string } {
    switch (settingKey) {
      case 'pickup_timeout_minutes':
        const timeout = parseInt(settingValue);
        if (isNaN(timeout)) {
          return { isValid: false, error: 'Timeout must be a valid number' };
        }
        if (timeout < 5 || timeout > 120) {
          return { isValid: false, error: 'Timeout must be between 5 and 120 minutes' };
        }
        return { isValid: true };
      default:
        // For unknown settings, just check it's not empty
        if (!settingValue || settingValue.trim() === '') {
          return { isValid: false, error: 'Setting value cannot be empty' };
        }
        return { isValid: true };
    }
  }
}

export const settingsService = new SettingsService();