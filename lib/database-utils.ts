import { query, transaction } from "./database"

// Action logging utilities
export interface ActionLogData {
  userId: number
  userRole: string
  actionType: string
  resourceType: string
  resourceId: string
  details?: Record<string, any>
  ipAddress?: string
  userAgent?: string
}

export interface LogFilter {
  userId?: number
  userRole?: string
  actionType?: string
  resourceType?: string
  resourceId?: string
  startDate?: Date
  endDate?: Date
  limit?: number
  offset?: number
}

/**
 * Log a user action to the action_logs table
 */
export async function logAction(actionData: ActionLogData): Promise<void> {
  const {
    userId,
    userRole,
    actionType,
    resourceType,
    resourceId,
    details,
    ipAddress,
    userAgent,
  } = actionData

  await query(
    `INSERT INTO action_logs 
     (user_id, user_role, action_type, resource_type, resource_id, details, ip_address, user_agent)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [userId, userRole, actionType, resourceType, resourceId, JSON.stringify(details || {}), ipAddress, userAgent],
  )
}

/**
 * Get action logs with optional filtering
 */
export async function getActionLogs(filters: LogFilter = {}) {
  let whereClause = "WHERE 1=1"
  const params: any[] = []
  let paramCount = 0

  if (filters.userId) {
    whereClause += ` AND user_id = $${++paramCount}`
    params.push(filters.userId)
  }

  if (filters.userRole) {
    whereClause += ` AND user_role = $${++paramCount}`
    params.push(filters.userRole)
  }

  if (filters.actionType) {
    whereClause += ` AND action_type = $${++paramCount}`
    params.push(filters.actionType)
  }

  if (filters.resourceType) {
    whereClause += ` AND resource_type = $${++paramCount}`
    params.push(filters.resourceType)
  }

  if (filters.resourceId) {
    whereClause += ` AND resource_id = $${++paramCount}`
    params.push(filters.resourceId)
  }

  if (filters.startDate) {
    whereClause += ` AND created_at >= $${++paramCount}`
    params.push(filters.startDate)
  }

  if (filters.endDate) {
    whereClause += ` AND created_at <= $${++paramCount}`
    params.push(filters.endDate)
  }

  const limit = filters.limit || 100
  const offset = filters.offset || 0

  const result = await query(
    `SELECT 
       id, user_id, user_role, action_type, resource_type, resource_id, 
       details, ip_address, user_agent, created_at
     FROM action_logs 
     ${whereClause}
     ORDER BY created_at DESC
     LIMIT $${++paramCount} OFFSET $${++paramCount}`,
    [...params, limit, offset],
  )

  return result.rows
}

/**
 * Get action history for a specific user
 */
export async function getUserActionHistory(userId: number, limit: number = 50) {
  const result = await query(
    `SELECT 
       id, action_type, resource_type, resource_id, details, created_at
     FROM action_logs 
     WHERE user_id = $1
     ORDER BY created_at DESC
     LIMIT $2`,
    [userId, limit],
  )

  return result.rows
}

// Pickup monitoring utilities

/**
 * Start pickup monitoring for an order
 */
export async function startPickupMonitoring(orderId: number, timeoutMinutes: number = 20): Promise<void> {
  await query("SELECT start_pickup_monitoring($1, $2)", [orderId, timeoutMinutes])
}

/**
 * Stop pickup monitoring for an order
 */
export async function stopPickupMonitoring(orderId: number): Promise<void> {
  await query("SELECT stop_pickup_monitoring($1)", [orderId])
}

/**
 * Get all overdue pickups
 */
export async function getOverduePickups() {
  const result = await query("SELECT * FROM get_overdue_pickups()")
  return result.rows
}

/**
 * Update pickup monitoring alert status
 */
export async function markPickupAlertSent(orderId: number): Promise<void> {
  await query(
    "UPDATE pickup_monitors SET alert_sent = TRUE WHERE order_id = $1 AND status = 'active'",
    [orderId],
  )
}

// Store settings utilities

/**
 * Get store setting value
 */
export async function getStoreSetting(storeId: number, settingKey: string): Promise<string | null> {
  const result = await query(
    "SELECT setting_value FROM store_settings WHERE store_id = $1 AND setting_key = $2",
    [storeId, settingKey],
  )

  return result.rows.length > 0 ? result.rows[0].setting_value : null
}

/**
 * Set store setting value
 */
export async function setStoreSetting(
  storeId: number,
  settingKey: string,
  settingValue: string,
  updatedBy: number,
): Promise<void> {
  await query(
    `INSERT INTO store_settings (store_id, setting_key, setting_value, updated_by)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (store_id, setting_key) 
     DO UPDATE SET 
       setting_value = EXCLUDED.setting_value,
       updated_by = EXCLUDED.updated_by,
       updated_at = CURRENT_TIMESTAMP`,
    [storeId, settingKey, settingValue, updatedBy],
  )
}

/**
 * Get all settings for a store
 */
export async function getStoreSettings(storeId: number) {
  const result = await query(
    `SELECT setting_key, setting_value, updated_by, updated_at 
     FROM store_settings 
     WHERE store_id = $1
     ORDER BY setting_key`,
    [storeId],
  )

  return result.rows
}

// Order utilities

/**
 * Generate a unique order number
 */
export async function generateOrderNumber(): Promise<string> {
  const result = await query("SELECT generate_order_number() as order_number")
  return result.rows[0].order_number
}

/**
 * Get order with full details including creator and rider information
 */
export async function getOrderWithDetails(orderId: number) {
  const result = await query(
    `SELECT 
       o.*,
       creator.full_name as creator_name,
       creator.role as creator_role,
       rider.full_name as rider_name,
       rider.phone as rider_phone,
       s.name as store_name
     FROM orders o
     LEFT JOIN users creator ON o.created_by = creator.id
     LEFT JOIN users rider ON o.assigned_rider_id = rider.id
     LEFT JOIN stores s ON o.store_id = s.id
     WHERE o.id = $1`,
    [orderId],
  )

  return result.rows.length > 0 ? result.rows[0] : null
}

/**
 * Get orders created by a specific user
 */
export async function getOrdersByCreator(creatorId: number, limit: number = 50) {
  const result = await query(
    `SELECT 
       o.*,
       rider.full_name as rider_name,
       s.name as store_name
     FROM orders o
     LEFT JOIN users rider ON o.assigned_rider_id = rider.id
     LEFT JOIN stores s ON o.store_id = s.id
     WHERE o.created_by = $1
     ORDER BY o.created_at DESC
     LIMIT $2`,
    [creatorId, limit],
  )

  return result.rows
}

/**
 * Update order status with automatic logging
 */
export async function updateOrderStatus(orderId: number, newStatus: string, updatedBy?: number): Promise<void> {
  await transaction(async (client) => {
    // Update the order status
    await client.query("UPDATE orders SET status = $1 WHERE id = $2", [newStatus, orderId])

    // The trigger will automatically log this change
    // Additional specific status updates can be handled here if needed
    if (newStatus === "collected") {
      await client.query("UPDATE orders SET collected_at = CURRENT_TIMESTAMP WHERE id = $1", [orderId])
      // Stop pickup monitoring when order is collected
      await client.query("SELECT stop_pickup_monitoring($1)", [orderId])
    } else if (newStatus === "delivered") {
      await client.query("UPDATE orders SET delivered_at = CURRENT_TIMESTAMP WHERE id = $1", [orderId])
    }
  })
}