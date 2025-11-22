import { type NextRequest, NextResponse } from "next/server"
import { requireAuthWithLogging } from "@/lib/action-logging-middleware"
import { actionLoggingService } from "@/lib/action-logging"
import { query } from "@/lib/database"

export const GET = requireAuthWithLogging(
  ['controller', 'otl', 'regional_manager', 'central_admin'],
  {
    actionType: 'GET_ACTION_LOGS',
    resourceType: 'log',
  }
)(async (request: NextRequest, user) => {
  try {
    const { searchParams } = new URL(request.url)
    
    const filters = {
      userId: searchParams.get('userId') ? parseInt(searchParams.get('userId')!) : undefined,
      userRole: searchParams.get('userRole') || undefined,
      actionType: searchParams.get('actionType') || undefined,
      resourceType: searchParams.get('resourceType') || undefined,
      resourceId: searchParams.get('resourceId') || undefined,
      startDate: searchParams.get('startDate') ? new Date(searchParams.get('startDate')!) : undefined,
      endDate: searchParams.get('endDate') ? new Date(searchParams.get('endDate')!) : undefined,
      limit: searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : 50,
      offset: searchParams.get('offset') ? parseInt(searchParams.get('offset')!) : 0,
    }

    // Apply role-based filtering
    const roleBasedFilters = await applyRoleBasedFiltering(user, filters)

    // Remove undefined values
    Object.keys(roleBasedFilters).forEach(key => {
      if (roleBasedFilters[key as keyof typeof roleBasedFilters] === undefined) {
        delete roleBasedFilters[key as keyof typeof roleBasedFilters]
      }
    })

    const logs = await actionLoggingService.getActionLogs(roleBasedFilters)

    // Get total count for pagination
    const totalCount = await getTotalLogCount(user, roleBasedFilters)

    return NextResponse.json({
      success: true,
      data: logs,
      count: logs.length,
      totalCount,
      hasMore: (roleBasedFilters.offset || 0) + logs.length < totalCount,
    })
  } catch (error) {
    console.error('Failed to get action logs:', error)
    return NextResponse.json(
      { error: 'Failed to get action logs' },
      { status: 500 }
    )
  }
})

/**
 * Apply role-based filtering to ensure users only see logs they're authorized to view
 */
async function applyRoleBasedFiltering(user: any, filters: any) {
  const roleBasedFilters = { ...filters }

  switch (user.role) {
    case 'controller':
      // Controllers can only see logs for their store
      if (user.store_id) {
        // Get orders from their store to filter by
        const storeOrdersResult = await query(
          'SELECT id FROM orders WHERE store_id = $1',
          [user.store_id]
        )
        const storeOrderIds = storeOrdersResult.rows.map(row => row.id.toString())
        
        // If filtering by resource type 'order', limit to store orders
        if (filters.resourceType === 'order' || !filters.resourceType) {
          roleBasedFilters.storeOrderIds = storeOrderIds
        }
      }
      break

    case 'otl':
      // OTLs can see logs for all stores they manage
      if (user.id) {
        const otlStoresResult = await query(
          'SELECT id FROM stores WHERE otl_id = $1',
          [user.id]
        )
        const otlStoreIds = otlStoresResult.rows.map(row => row.id)
        
        if (otlStoreIds.length > 0) {
          const otlOrdersResult = await query(
            'SELECT id FROM orders WHERE store_id = ANY($1)',
            [otlStoreIds]
          )
          const otlOrderIds = otlOrdersResult.rows.map(row => row.id.toString())
          roleBasedFilters.otlOrderIds = otlOrderIds
        }
      }
      break

    case 'regional_manager':
      // Regional managers can see logs for their region
      // Implementation depends on regional structure
      break

    case 'central_admin':
      // Central admins can see all logs - no additional filtering
      break

    default:
      // Unknown role - restrict to user's own actions
      roleBasedFilters.userId = user.id
      break
  }

  return roleBasedFilters
}

/**
 * Get total count of logs for pagination
 */
async function getTotalLogCount(user: any, filters: any): Promise<number> {
  try {
    let whereClause = "WHERE 1=1"
    const params: any[] = []
    let paramIndex = 1

    // Apply the same role-based filtering logic for count
    const roleBasedFilters = await applyRoleBasedFiltering(user, filters)

    if (roleBasedFilters.userId) {
      whereClause += ` AND user_id = $${paramIndex}`
      params.push(roleBasedFilters.userId)
      paramIndex++
    }

    if (roleBasedFilters.userRole) {
      whereClause += ` AND user_role = $${paramIndex}`
      params.push(roleBasedFilters.userRole)
      paramIndex++
    }

    if (roleBasedFilters.actionType) {
      whereClause += ` AND action_type = $${paramIndex}`
      params.push(roleBasedFilters.actionType)
      paramIndex++
    }

    if (roleBasedFilters.resourceType) {
      whereClause += ` AND resource_type = $${paramIndex}`
      params.push(roleBasedFilters.resourceType)
      paramIndex++
    }

    if (roleBasedFilters.resourceId) {
      whereClause += ` AND resource_id = $${paramIndex}`
      params.push(roleBasedFilters.resourceId)
      paramIndex++
    }

    if (roleBasedFilters.startDate) {
      whereClause += ` AND created_at >= $${paramIndex}`
      params.push(roleBasedFilters.startDate)
      paramIndex++
    }

    if (roleBasedFilters.endDate) {
      whereClause += ` AND created_at <= $${paramIndex}`
      params.push(roleBasedFilters.endDate)
      paramIndex++
    }

    const result = await query(
      `SELECT COUNT(*) as count FROM action_logs ${whereClause}`,
      params
    )

    return parseInt(result.rows[0].count)
  } catch (error) {
    console.error('Failed to get total log count:', error)
    return 0
  }
}