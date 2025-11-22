import { query, transaction } from "./database"
import { User } from "./auth"

export interface ActionLog {
  id?: number
  userId: number
  userRole: string
  actionType: string
  resourceType?: string
  resourceId?: string
  details?: Record<string, any>
  ipAddress?: string
  userAgent?: string
  timestamp?: Date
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

export class ActionLoggingService {
  /**
   * Log a user action to the database
   */
  async logAction(actionLog: ActionLog): Promise<void> {
    try {
      const {
        userId,
        userRole,
        actionType,
        resourceType,
        resourceId,
        details,
        ipAddress,
        userAgent,
      } = actionLog

      await query(
        `INSERT INTO action_logs 
         (user_id, user_role, action_type, resource_type, resource_id, details, ip_address, user_agent, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, CURRENT_TIMESTAMP)`,
        [
          userId,
          userRole,
          actionType,
          resourceType || null,
          resourceId || null,
          details ? JSON.stringify(details) : null,
          ipAddress || null,
          userAgent || null,
        ]
      )
    } catch (error) {
      console.error("Failed to log action:", error)
      // Don't throw error to prevent breaking the main operation
    }
  }

  /**
   * Get action logs with optional filtering
   */
  async getActionLogs(filters: LogFilter = {}): Promise<ActionLog[]> {
    try {
      let whereClause = "WHERE 1=1"
      const params: any[] = []
      let paramIndex = 1

      if (filters.userId) {
        whereClause += ` AND user_id = $${paramIndex}`
        params.push(filters.userId)
        paramIndex++
      }

      if (filters.userRole) {
        whereClause += ` AND user_role = $${paramIndex}`
        params.push(filters.userRole)
        paramIndex++
      }

      if (filters.actionType) {
        whereClause += ` AND action_type = $${paramIndex}`
        params.push(filters.actionType)
        paramIndex++
      }

      if (filters.resourceType) {
        whereClause += ` AND resource_type = $${paramIndex}`
        params.push(filters.resourceType)
        paramIndex++
      }

      if (filters.resourceId) {
        whereClause += ` AND resource_id = $${paramIndex}`
        params.push(filters.resourceId)
        paramIndex++
      }

      if (filters.startDate) {
        whereClause += ` AND created_at >= $${paramIndex}`
        params.push(filters.startDate)
        paramIndex++
      }

      if (filters.endDate) {
        whereClause += ` AND created_at <= $${paramIndex}`
        params.push(filters.endDate)
        paramIndex++
      }

      const limit = filters.limit || 100
      const offset = filters.offset || 0

      const result = await query(
        `SELECT id, user_id as "userId", user_role as "userRole", action_type as "actionType",
                resource_type as "resourceType", resource_id as "resourceId", details,
                ip_address as "ipAddress", user_agent as "userAgent", created_at as "timestamp"
         FROM action_logs 
         ${whereClause}
         ORDER BY created_at DESC
         LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
        [...params, limit, offset]
      )

      return result.rows.map(row => ({
        ...row,
        details: row.details ? this.safeJsonParse(row.details) : null,
      }))
    } catch (error) {
      console.error("Failed to get action logs:", error)
      throw error
    }
  }

  /**
   * Get action history for a specific user
   */
  async getUserActionHistory(userId: number, limit: number = 50): Promise<ActionLog[]> {
    return this.getActionLogs({ userId, limit })
  }

  /**
   * Get action logs for a specific resource
   */
  async getResourceActionHistory(
    resourceType: string,
    resourceId: string,
    limit: number = 50
  ): Promise<ActionLog[]> {
    return this.getActionLogs({ resourceType, resourceId, limit })
  }

  /**
   * Log order-related actions
   */
  async logOrderAction(
    user: User,
    actionType: string,
    orderId: string,
    details?: Record<string, any>,
    ipAddress?: string,
    userAgent?: string
  ): Promise<void> {
    await this.logAction({
      userId: user.id,
      userRole: user.role,
      actionType,
      resourceType: "order",
      resourceId: orderId,
      details,
      ipAddress,
      userAgent,
    })
  }

  /**
   * Log user authentication actions
   */
  async logAuthAction(
    userId: number,
    userRole: string,
    actionType: string,
    details?: Record<string, any>,
    ipAddress?: string,
    userAgent?: string
  ): Promise<void> {
    await this.logAction({
      userId,
      userRole,
      actionType,
      resourceType: "auth",
      details,
      ipAddress,
      userAgent,
    })
  }

  /**
   * Log system configuration changes
   */
  async logConfigAction(
    user: User,
    actionType: string,
    configKey: string,
    details?: Record<string, any>,
    ipAddress?: string,
    userAgent?: string
  ): Promise<void> {
    await this.logAction({
      userId: user.id,
      userRole: user.role,
      actionType,
      resourceType: "config",
      resourceId: configKey,
      details,
      ipAddress,
      userAgent,
    })
  }

  /**
   * Safely parse JSON, returning null if parsing fails
   */
  private safeJsonParse(jsonString: string): any {
    try {
      return JSON.parse(jsonString)
    } catch (error) {
      console.warn("Failed to parse JSON details:", jsonString, error)
      return null
    }
  }
}

// Singleton instance
export const actionLoggingService = new ActionLoggingService()