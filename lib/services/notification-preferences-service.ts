// Notification preferences service for managing user notification settings

import { query, transaction } from '../database';
import { User } from '../types/order';

export interface NotificationPreference {
  id: number;
  userId: number;
  notificationType: string;
  channel: string; // 'websocket', 'email', 'sms', 'push'
  enabled: boolean;
  settings: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

export interface NotificationSettings {
  pickupAlerts: {
    websocket: boolean;
    email: boolean;
    sms: boolean;
    threshold: number; // minutes overdue before alert
  };
  orderStatusChanges: {
    websocket: boolean;
    email: boolean;
    sms: boolean;
    statuses: string[]; // which status changes to notify about
  };
  riderUpdates: {
    websocket: boolean;
    email: boolean;
    availabilityChanges: boolean;
  };
  systemAlerts: {
    websocket: boolean;
    email: boolean;
    maintenanceNotices: boolean;
    systemErrors: boolean;
  };
}

export class NotificationPreferencesService {
  /**
   * Get user's notification preferences
   */
  async getUserPreferences(userId: number): Promise<NotificationSettings> {
    const result = await query(
      `SELECT notification_type, channel, enabled, settings 
       FROM notification_preferences 
       WHERE user_id = $1`,
      [userId]
    );

    // Default settings
    const defaultSettings: NotificationSettings = {
      pickupAlerts: {
        websocket: true,
        email: false,
        sms: false,
        threshold: 20 // 20 minutes
      },
      orderStatusChanges: {
        websocket: true,
        email: false,
        sms: false,
        statuses: ['assigned', 'collected', 'delivered', 'cancelled']
      },
      riderUpdates: {
        websocket: true,
        email: false,
        availabilityChanges: true
      },
      systemAlerts: {
        websocket: true,
        email: true,
        maintenanceNotices: true,
        systemErrors: false
      }
    };

    // Apply user preferences over defaults
    for (const row of result.rows) {
      const { notification_type, channel, enabled, settings } = row;
      
      if (defaultSettings[notification_type as keyof NotificationSettings]) {
        const typeSettings = defaultSettings[notification_type as keyof NotificationSettings] as any;
        typeSettings[channel] = enabled;
        
        // Apply additional settings if they exist
        if (settings) {
          Object.assign(typeSettings, JSON.parse(settings));
        }
      }
    }

    return defaultSettings;
  }

  /**
   * Update user's notification preferences
   */
  async updateUserPreferences(userId: number, preferences: Partial<NotificationSettings>): Promise<void> {
    await transaction(async (client) => {
      for (const [notificationType, typeSettings] of Object.entries(preferences)) {
        for (const [channel, enabled] of Object.entries(typeSettings)) {
          if (typeof enabled === 'boolean') {
            // Update or insert preference
            await client.query(`
              INSERT INTO notification_preferences (user_id, notification_type, channel, enabled, updated_at)
              VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP)
              ON CONFLICT (user_id, notification_type, channel)
              DO UPDATE SET 
                enabled = EXCLUDED.enabled,
                updated_at = CURRENT_TIMESTAMP
            `, [userId, notificationType, channel, enabled]);
          } else if (typeof enabled === 'object') {
            // Handle complex settings
            await client.query(`
              INSERT INTO notification_preferences (user_id, notification_type, channel, enabled, settings, updated_at)
              VALUES ($1, $2, 'websocket', true, $3, CURRENT_TIMESTAMP)
              ON CONFLICT (user_id, notification_type, channel)
              DO UPDATE SET 
                settings = EXCLUDED.settings,
                updated_at = CURRENT_TIMESTAMP
            `, [userId, notificationType, JSON.stringify(enabled)]);
          }
        }
      }
    });
  }

  /**
   * Get users who should receive a specific notification type
   */
  async getUsersForNotification(
    notificationType: string, 
    channel: string, 
    storeId?: number
  ): Promise<User[]> {
    let usersQuery = `
      SELECT DISTINCT u.id, u.username, u.email, u.role, u.full_name, 
             u.phone, u.status, u.store_id, u.created_at, u.last_login
      FROM users u
      LEFT JOIN notification_preferences np ON u.id = np.user_id 
        AND np.notification_type = $1 
        AND np.channel = $2
      WHERE u.status = 'active'
        AND (np.enabled IS NULL OR np.enabled = true)
    `;

    const queryParams: any[] = [notificationType, channel];

    // Filter by store if specified
    if (storeId) {
      usersQuery += ` AND (u.store_id = $3 OR u.role IN ('otl', 'admin'))`;
      queryParams.push(storeId);
    }

    // Filter by roles that should receive notifications
    usersQuery += ` AND u.role IN ('controller', 'otl', 'admin')`;

    const result = await query(usersQuery, queryParams);

    return result.rows.map(row => ({
      id: row.id,
      username: row.username,
      email: row.email,
      role: row.role,
      fullName: row.full_name,
      phone: row.phone,
      status: row.status,
      storeId: row.store_id,
      createdAt: row.created_at,
      lastLogin: row.last_login
    }));
  }

  /**
   * Check if user should receive a specific notification
   */
  async shouldReceiveNotification(
    userId: number, 
    notificationType: string, 
    channel: string
  ): Promise<boolean> {
    const result = await query(
      `SELECT enabled FROM notification_preferences 
       WHERE user_id = $1 AND notification_type = $2 AND channel = $3`,
      [userId, notificationType, channel]
    );

    // Default to enabled if no preference is set
    if (result.rows.length === 0) {
      return true;
    }

    return result.rows[0].enabled;
  }

  /**
   * Get notification threshold for pickup alerts
   */
  async getPickupAlertThreshold(userId: number): Promise<number> {
    const result = await query(
      `SELECT settings FROM notification_preferences 
       WHERE user_id = $1 AND notification_type = 'pickupAlerts' AND channel = 'websocket'`,
      [userId]
    );

    if (result.rows.length === 0 || !result.rows[0].settings) {
      return 20; // Default 20 minutes
    }

    const settings = JSON.parse(result.rows[0].settings);
    return settings.threshold || 20;
  }

  /**
   * Get order status changes user wants to be notified about
   */
  async getOrderStatusNotificationTypes(userId: number): Promise<string[]> {
    const result = await query(
      `SELECT settings FROM notification_preferences 
       WHERE user_id = $1 AND notification_type = 'orderStatusChanges' AND channel = 'websocket'`,
      [userId]
    );

    if (result.rows.length === 0 || !result.rows[0].settings) {
      return ['assigned', 'collected', 'delivered', 'cancelled']; // Default statuses
    }

    const settings = JSON.parse(result.rows[0].settings);
    return settings.statuses || ['assigned', 'collected', 'delivered', 'cancelled'];
  }

  /**
   * Initialize default preferences for a new user
   */
  async initializeDefaultPreferences(userId: number, userRole: string): Promise<void> {
    const defaultPreferences: NotificationSettings = {
      pickupAlerts: {
        websocket: true,
        email: userRole === 'otl' || userRole === 'admin',
        sms: false,
        threshold: 20
      },
      orderStatusChanges: {
        websocket: true,
        email: false,
        sms: false,
        statuses: ['assigned', 'collected', 'delivered', 'cancelled']
      },
      riderUpdates: {
        websocket: userRole === 'controller' || userRole === 'otl',
        email: false,
        availabilityChanges: true
      },
      systemAlerts: {
        websocket: true,
        email: userRole === 'otl' || userRole === 'admin',
        maintenanceNotices: userRole === 'otl' || userRole === 'admin',
        systemErrors: userRole === 'admin'
      }
    };

    await this.updateUserPreferences(userId, defaultPreferences);
  }

  /**
   * Bulk update preferences for multiple users
   */
  async bulkUpdatePreferences(
    userIds: number[], 
    notificationType: string, 
    channel: string, 
    enabled: boolean
  ): Promise<void> {
    if (userIds.length === 0) return;

    const placeholders = userIds.map((_, index) => `$${index + 4}`).join(',');
    
    await query(`
      INSERT INTO notification_preferences (user_id, notification_type, channel, enabled, updated_at)
      SELECT unnest(ARRAY[${placeholders}]), $1, $2, $3, CURRENT_TIMESTAMP
      ON CONFLICT (user_id, notification_type, channel)
      DO UPDATE SET 
        enabled = EXCLUDED.enabled,
        updated_at = CURRENT_TIMESTAMP
    `, [notificationType, channel, enabled, ...userIds]);
  }

  /**
   * Get notification statistics
   */
  async getNotificationStats(): Promise<Record<string, any>> {
    const totalUsersResult = await query(
      `SELECT COUNT(*) as count FROM users WHERE status = 'active'`
    );

    const preferencesResult = await query(`
      SELECT notification_type, channel, 
             COUNT(*) as total_users,
             COUNT(*) FILTER (WHERE enabled = true) as enabled_users,
             COUNT(*) FILTER (WHERE enabled = false) as disabled_users
      FROM notification_preferences np
      JOIN users u ON np.user_id = u.id
      WHERE u.status = 'active'
      GROUP BY notification_type, channel
      ORDER BY notification_type, channel
    `);

    return {
      totalActiveUsers: parseInt(totalUsersResult.rows[0].count),
      preferenceBreakdown: preferencesResult.rows.map(row => ({
        notificationType: row.notification_type,
        channel: row.channel,
        totalUsers: parseInt(row.total_users),
        enabledUsers: parseInt(row.enabled_users),
        disabledUsers: parseInt(row.disabled_users),
        enabledPercentage: Math.round((parseInt(row.enabled_users) / parseInt(row.total_users)) * 100)
      }))
    };
  }
}

// Export singleton instance
export const notificationPreferencesService = new NotificationPreferencesService();