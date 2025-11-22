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
  timestamp: Date
  // Enriched fields
  userName?: string
  userEmail?: string
  actionDisplayName?: string
  timeAgo?: string
  resourceContext?: Record<string, any>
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

export interface ActionLogResponse {
  success: boolean
  data: ActionLog[]
  count: number
  totalCount: number
  hasMore: boolean
  error?: string
}

export interface AuditTrailResponse {
  success: boolean
  data: {
    resourceType: string
    resourceId: string
    auditTrail: ActionLog[]
    totalEntries: number
  }
  error?: string
}

export const ACTION_TYPES = [
  'create_order',
  'assign_order',
  'queue_order',
  'update_order_status',
  'cancel_order',
  'pickup_timeout',
  'reassign_order',
  'login',
  'logout',
  'update_config',
  'view_logs'
] as const

export const RESOURCE_TYPES = [
  'order',
  'user',
  'store',
  'config',
  'auth',
  'log'
] as const

export const USER_ROLES = [
  'rider',
  'controller',
  'otl',
  'regional_manager',
  'central_admin'
] as const

export type ActionType = typeof ACTION_TYPES[number]
export type ResourceType = typeof RESOURCE_TYPES[number]
export type UserRole = typeof USER_ROLES[number]