// PickupMonitoringService - Manages pickup timeout monitoring and notifications

import { query, transaction } from '../database';
import { 
  PickupMonitor, 
  PickupAlert, 
  PickupNotification, 
  StoreSetting,
  Order 
} from '../types/order';
import { realTimeNotificationService } from './real-time-notification-service';

export class PickupMonitoringService {
  private monitoringIntervals: Map<number, NodeJS.Timeout> = new Map();
  private readonly DEFAULT_TIMEOUT_MINUTES = 20;

  /**
   * Starts pickup monitoring for an assigned order
   */
  async startPickupTimer(orderId: number, customTimeoutMinutes?: number): Promise<void> {
    // Get order details to determine store and timeout
    const order = await this.getOrderById(orderId);
    if (!order) {
      throw new Error(`Order ${orderId} not found`);
    }

    if (!order.assignedRiderId) {
      throw new Error(`Order ${orderId} is not assigned to a rider`);
    }

    // Get timeout setting for the store
    const timeoutMinutes = customTimeoutMinutes || await this.getPickupTimeoutForStore(order.storeId);

    // Check if monitoring already exists for this order
    const existingMonitor = await this.getActiveMonitorForOrder(orderId);
    if (existingMonitor) {
      // Update existing monitor
      await this.updatePickupMonitor(existingMonitor.id, timeoutMinutes);
    } else {
      // Create new monitor
      await this.createPickupMonitor(orderId, timeoutMinutes);
    }

    // Set up in-memory timer for real-time monitoring
    this.setupMonitoringTimer(orderId, timeoutMinutes);

    console.log(`Pickup monitoring started for order ${orderId} with ${timeoutMinutes} minute timeout`);
  }

  /**
   * Stops pickup monitoring when rider confirms pickup
   */
  async stopPickupTimer(orderId: number): Promise<void> {
    // Update database monitor status
    await query(
      `UPDATE pickup_monitors 
       SET status = 'completed', updated_at = CURRENT_TIMESTAMP 
       WHERE order_id = $1 AND status = 'active'`,
      [orderId]
    );

    // Clear in-memory timer
    const timer = this.monitoringIntervals.get(orderId);
    if (timer) {
      clearTimeout(timer);
      this.monitoringIntervals.delete(orderId);
    }

    console.log(`Pickup monitoring stopped for order ${orderId}`);
  }

  /**
   * Cancels pickup monitoring (e.g., when order is cancelled or reassigned)
   */
  async cancelPickupTimer(orderId: number): Promise<void> {
    // Update database monitor status
    await query(
      `UPDATE pickup_monitors 
       SET status = 'cancelled', updated_at = CURRENT_TIMESTAMP 
       WHERE order_id = $1 AND status = 'active'`,
      [orderId]
    );

    // Clear in-memory timer
    const timer = this.monitoringIntervals.get(orderId);
    if (timer) {
      clearTimeout(timer);
      this.monitoringIntervals.delete(orderId);
    }

    console.log(`Pickup monitoring cancelled for order ${orderId}`);
  }

  /**
   * Gets all overdue pickup alerts for controllers
   */
  async getOverduePickups(storeId?: number): Promise<PickupAlert[]> {
    let alertsQuery = `
      SELECT 
        pm.order_id,
        o.order_number,
        o.title as order_title,
        o.pickup_location,
        o.assigned_at,
        u.full_name as rider_name,
        pm.timeout_minutes,
        pm.start_time,
        EXTRACT(EPOCH FROM (CURRENT_TIMESTAMP - pm.start_time))/60 as minutes_elapsed
      FROM pickup_monitors pm
      JOIN orders o ON pm.order_id = o.id
      JOIN users u ON o.assigned_rider_id = u.id
      WHERE pm.status = 'active' 
        AND CURRENT_TIMESTAMP > (pm.start_time + INTERVAL '1 minute' * pm.timeout_minutes)
        AND o.status IN ('assigned', 'collected')
    `;

    const queryParams: any[] = [];

    if (storeId) {
      alertsQuery += ' AND o.store_id = $1';
      queryParams.push(storeId);
    }

    alertsQuery += ' ORDER BY pm.start_time ASC';

    const result = await query(alertsQuery, queryParams);

    return result.rows.map(row => ({
      orderId: row.order_id.toString(),
      orderNumber: row.order_number,
      riderName: row.rider_name,
      timeOverdue: Math.floor(row.minutes_elapsed - row.timeout_minutes),
      orderTitle: row.order_title || 'Untitled Order',
      pickupLocation: row.pickup_location || 'Location not specified',
      assignedAt: row.assigned_at
    }));
  }

  /**
   * Processes overdue pickups and sends notifications
   */
  async processOverduePickups(): Promise<PickupNotification[]> {
    const overduePickups = await this.getOverduePickups();
    const notifications: PickupNotification[] = [];

    for (const pickup of overduePickups) {
      // Check if alert has already been sent
      const monitor = await this.getActiveMonitorForOrder(parseInt(pickup.orderId));
      if (monitor && !monitor.alertSent) {
        // Mark alert as sent
        await query(
          `UPDATE pickup_monitors 
           SET alert_sent = TRUE, updated_at = CURRENT_TIMESTAMP 
           WHERE id = $1`,
          [monitor.id]
        );

        // Create notification
        const notification: PickupNotification = {
          id: `pickup-alert-${pickup.orderId}-${Date.now()}`,
          orderId: parseInt(pickup.orderId),
          orderNumber: pickup.orderNumber,
          riderName: pickup.riderName,
          timeOverdue: pickup.timeOverdue,
          orderTitle: pickup.orderTitle,
          pickupLocation: pickup.pickupLocation,
          assignedAt: pickup.assignedAt,
          notificationSentAt: new Date(),
          severity: pickup.timeOverdue > 30 ? 'critical' : 'warning'
        };

        notifications.push(notification);

        // Send real-time notification
        await realTimeNotificationService.sendPickupAlert(pickup, 'new');

        // In a real system, this would also send email, SMS, push notifications, etc.
        console.log(`Pickup alert sent for order ${pickup.orderId}: ${pickup.timeOverdue} minutes overdue`);
      }
    }

    return notifications;
  }

  /**
   * Updates pickup timeout setting for a store (OTL users only)
   */
  async updatePickupTimeout(storeId: number, timeoutMinutes: number, updatedBy: number): Promise<void> {
    if (timeoutMinutes < 5 || timeoutMinutes > 120) {
      throw new Error('Pickup timeout must be between 5 and 120 minutes');
    }

    // Verify user has permission to update store settings
    const user = await query('SELECT role, store_id FROM users WHERE id = $1', [updatedBy]);
    if (user.rows.length === 0) {
      throw new Error('User not found');
    }

    const userRole = user.rows[0].role;
    const userStoreId = user.rows[0].store_id;

    if (userRole !== 'otl' && userRole !== 'admin') {
      throw new Error('Only OTL users and admins can update pickup timeout settings');
    }

    // For OTL users, verify they manage this store
    if (userRole === 'otl') {
      const storeCheck = await query('SELECT id FROM stores WHERE id = $1 AND otl_id = $2', [storeId, updatedBy]);
      if (storeCheck.rows.length === 0) {
        throw new Error('OTL user can only update settings for stores they manage');
      }
    }

    // Update or insert store setting
    await query(`
      INSERT INTO store_settings (store_id, setting_key, setting_value, updated_by, updated_at)
      VALUES ($1, 'pickup_timeout_minutes', $2, $3, CURRENT_TIMESTAMP)
      ON CONFLICT (store_id, setting_key)
      DO UPDATE SET 
        setting_value = EXCLUDED.setting_value,
        updated_by = EXCLUDED.updated_by,
        updated_at = CURRENT_TIMESTAMP
    `, [storeId, timeoutMinutes.toString(), updatedBy]);

    console.log(`Pickup timeout updated to ${timeoutMinutes} minutes for store ${storeId} by user ${updatedBy}`);
  }

  /**
   * Gets pickup timeout setting for a store
   */
  async getPickupTimeoutForStore(storeId: number): Promise<number> {
    const result = await query(
      `SELECT setting_value FROM store_settings 
       WHERE store_id = $1 AND setting_key = 'pickup_timeout_minutes'`,
      [storeId]
    );

    if (result.rows.length === 0) {
      return this.DEFAULT_TIMEOUT_MINUTES;
    }

    return parseInt(result.rows[0].setting_value) || this.DEFAULT_TIMEOUT_MINUTES;
  }

  /**
   * Gets all store settings for pickup timeouts
   */
  async getAllPickupTimeoutSettings(): Promise<StoreSetting[]> {
    const result = await query(`
      SELECT ss.*, s.name as store_name
      FROM store_settings ss
      JOIN stores s ON ss.store_id = s.id
      WHERE ss.setting_key = 'pickup_timeout_minutes'
      ORDER BY s.name
    `);

    return result.rows.map(row => ({
      id: row.id,
      storeId: row.store_id,
      settingKey: row.setting_key,
      settingValue: row.setting_value,
      updatedBy: row.updated_by,
      updatedAt: row.updated_at
    }));
  }

  /**
   * Initializes monitoring for all active assigned orders on service startup
   */
  async initializeActiveMonitoring(): Promise<void> {
    const activeMonitors = await query(`
      SELECT pm.*, o.store_id
      FROM pickup_monitors pm
      JOIN orders o ON pm.order_id = o.id
      WHERE pm.status = 'active' 
        AND o.status IN ('assigned', 'collected')
    `);

    for (const monitor of activeMonitors.rows) {
      const timeElapsed = Math.floor((Date.now() - new Date(monitor.start_time).getTime()) / (1000 * 60));
      const remainingTime = monitor.timeout_minutes - timeElapsed;

      if (remainingTime > 0) {
        // Set up timer for remaining time
        this.setupMonitoringTimer(monitor.order_id, remainingTime);
      } else {
        // Already overdue, process immediately
        await this.processOverduePickups();
      }
    }

    console.log(`Initialized monitoring for ${activeMonitors.rows.length} active orders`);
  }

  /**
   * Background job to process overdue pickups (should be called periodically)
   */
  async runBackgroundMonitoring(): Promise<void> {
    try {
      const notifications = await this.processOverduePickups();
      if (notifications.length > 0) {
        console.log(`Processed ${notifications.length} overdue pickup notifications`);
      }
    } catch (error) {
      console.error('Error in background pickup monitoring:', error);
    }
  }

  // Private helper methods

  private async createPickupMonitor(orderId: number, timeoutMinutes: number): Promise<PickupMonitor> {
    const result = await query(`
      INSERT INTO pickup_monitors (order_id, timeout_minutes, start_time, status)
      VALUES ($1, $2, CURRENT_TIMESTAMP, 'active')
      RETURNING *
    `, [orderId, timeoutMinutes]);

    return this.mapDatabaseMonitorToMonitor(result.rows[0]);
  }

  private async updatePickupMonitor(monitorId: number, timeoutMinutes: number): Promise<void> {
    await query(`
      UPDATE pickup_monitors 
      SET timeout_minutes = $1, start_time = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
      WHERE id = $2
    `, [timeoutMinutes, monitorId]);
  }

  private async getActiveMonitorForOrder(orderId: number): Promise<PickupMonitor | null> {
    const result = await query(
      'SELECT * FROM pickup_monitors WHERE order_id = $1 AND status = $2',
      [orderId, 'active']
    );

    if (result.rows.length === 0) {
      return null;
    }

    return this.mapDatabaseMonitorToMonitor(result.rows[0]);
  }

  private async getOrderById(orderId: number): Promise<Order | null> {
    const result = await query(
      'SELECT * FROM orders WHERE id = $1',
      [orderId]
    );

    if (result.rows.length === 0) {
      return null;
    }

    const dbOrder = result.rows[0];
    return {
      id: dbOrder.id,
      orderNumber: dbOrder.order_number,
      storeId: dbOrder.store_id,
      customerName: dbOrder.customer_name,
      customerPhone: dbOrder.customer_phone,
      customerAddress: dbOrder.customer_address,
      specialNotes: dbOrder.special_notes,
      parcelCount: dbOrder.parcel_count,
      qrCodes: dbOrder.qr_codes ? JSON.parse(dbOrder.qr_codes) : [],
      alerts: dbOrder.alerts ? JSON.parse(dbOrder.alerts) : [],
      status: dbOrder.status,
      assignedRiderId: dbOrder.assigned_rider_id,
      secondaryRiderId: dbOrder.secondary_rider_id,
      createdAt: dbOrder.created_at,
      assignedAt: dbOrder.assigned_at,
      collectedAt: dbOrder.collected_at,
      deliveredAt: dbOrder.delivered_at,
      returnedAt: dbOrder.returned_at,
      estimatedDeliveryTime: dbOrder.estimated_delivery_time,
      enterCode: dbOrder.enter_code,
      title: dbOrder.title,
      description: dbOrder.description,
      pickupLocation: dbOrder.pickup_location,
      qrCodeVisible: dbOrder.qr_code_visible,
      customerDeliveryCode: dbOrder.customer_delivery_code,
      createdBy: dbOrder.created_by
    };
  }

  private setupMonitoringTimer(orderId: number, timeoutMinutes: number): void {
    // Clear existing timer if any
    const existingTimer = this.monitoringIntervals.get(orderId);
    if (existingTimer) {
      clearTimeout(existingTimer);
    }

    // Set new timer
    const timer = setTimeout(async () => {
      try {
        await this.processOverduePickups();
        this.monitoringIntervals.delete(orderId);
      } catch (error) {
        console.error(`Error processing overdue pickup for order ${orderId}:`, error);
      }
    }, timeoutMinutes * 60 * 1000); // Convert minutes to milliseconds

    this.monitoringIntervals.set(orderId, timer);
  }

  private mapDatabaseMonitorToMonitor(dbMonitor: any): PickupMonitor {
    return {
      id: dbMonitor.id,
      orderId: dbMonitor.order_id,
      timeoutMinutes: dbMonitor.timeout_minutes,
      startTime: dbMonitor.start_time,
      alertSent: dbMonitor.alert_sent,
      status: dbMonitor.status,
      createdAt: dbMonitor.created_at,
      updatedAt: dbMonitor.updated_at
    };
  }

  /**
   * Cleanup method to clear all timers (useful for testing and shutdown)
   */
  cleanup(): void {
    for (const [orderId, timer] of this.monitoringIntervals) {
      clearTimeout(timer);
    }
    this.monitoringIntervals.clear();
  }
}

// Export singleton instance
export const pickupMonitoringService = new PickupMonitoringService();