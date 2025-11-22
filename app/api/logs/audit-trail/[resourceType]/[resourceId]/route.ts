import { type NextRequest, NextResponse } from "next/server"
import { requireAuthWithLogging } from "@/lib/action-logging-middleware"
import { actionLoggingService } from "@/lib/action-logging"
import { query } from "@/lib/database"

export const GET = requireAuthWithLogging(
  ['controller', 'otl', 'regional_manager', 'central_admin'],
  {
    actionType: 'GET_AUDIT_TRAIL',
    resourceType: 'log',
  }
)(async (request: NextRequest, { params }: { params: { resourceType: string, resourceId: string } }) => {
  try {
    const { resourceType, resourceId } = params

    // Validate resource type
    const validResourceTypes = ['order', 'user', 'store', 'config']
    if (!validResourceTypes.includes(resourceType)) {
      return NextResponse.json({
        success: false,
        error: 'Invalid resource type'
      }, { status: 400 })
    }

    // Check if user has permission to view this resource's audit trail
    const hasPermission = await checkAuditTrailPermission(user, resourceType, resourceId)
    if (!hasPermission) {
      return NextResponse.json({
        success: false,
        error: 'Access denied'
      }, { status: 403 })
    }

    // Get audit trail for the resource
    const auditTrail = await actionLoggingService.getResourceActionHistory(
      resourceType,
      resourceId,
      100 // Get more entries for audit trail
    )

    // Enrich audit trail with additional context
    const enrichedAuditTrail = await enrichAuditTrail(auditTrail, resourceType, resourceId)

    return NextResponse.json({
      success: true,
      data: {
        resourceType,
        resourceId,
        auditTrail: enrichedAuditTrail,
        totalEntries: enrichedAuditTrail.length
      }
    })
  } catch (error) {
    console.error('Failed to get audit trail:', error)
    return NextResponse.json(
      { error: 'Failed to get audit trail' },
      { status: 500 }
    )
  }
})

/**
 * Check if user has permission to view audit trail for a specific resource
 */
async function checkAuditTrailPermission(user: any, resourceType: string, resourceId: string): Promise<boolean> {
  try {
    switch (user.role) {
      case 'central_admin':
        return true // Admins can view all audit trails

      case 'regional_manager':
        // Regional managers can view audit trails for their region
        // Implementation depends on regional structure
        return true

      case 'otl':
        if (resourceType === 'order') {
          // Check if order belongs to a store managed by this OTL
          const result = await query(
            `SELECT o.id FROM orders o 
             JOIN stores s ON o.store_id = s.id 
             WHERE o.id = $1 AND s.otl_id = $2`,
            [resourceId, user.id]
          )
          return result.rows.length > 0
        }
        return true

      case 'controller':
        if (resourceType === 'order') {
          // Check if order belongs to controller's store
          const result = await query(
            'SELECT id FROM orders WHERE id = $1 AND store_id = $2',
            [resourceId, user.store_id]
          )
          return result.rows.length > 0
        }
        return false

      default:
        return false
    }
  } catch (error) {
    console.error('Error checking audit trail permission:', error)
    return false
  }
}

/**
 * Enrich audit trail with additional context information
 */
async function enrichAuditTrail(auditTrail: any[], resourceType: string, resourceId: string) {
  try {
    const enriched = []

    for (const entry of auditTrail) {
      const enrichedEntry = { ...entry }

      // Add user information
      try {
        const userResult = await query(
          'SELECT full_name, email FROM users WHERE id = $1',
          [entry.userId]
        )
        if (userResult.rows.length > 0) {
          enrichedEntry.userName = userResult.rows[0].full_name
          enrichedEntry.userEmail = userResult.rows[0].email
        }
      } catch (error) {
        console.warn('Failed to enrich user info for audit entry:', error)
      }

      // Add resource-specific context
      if (resourceType === 'order') {
        try {
          const orderResult = await query(
            'SELECT order_number, title, status FROM orders WHERE id = $1',
            [resourceId]
          )
          if (orderResult.rows.length > 0) {
            enrichedEntry.resourceContext = {
              orderNumber: orderResult.rows[0].order_number,
              title: orderResult.rows[0].title,
              currentStatus: orderResult.rows[0].status
            }
          }
        } catch (error) {
          console.warn('Failed to enrich order context for audit entry:', error)
        }
      }

      // Format action type for display
      enrichedEntry.actionDisplayName = formatActionType(entry.actionType)

      // Calculate time since action
      enrichedEntry.timeAgo = getTimeAgo(new Date(entry.timestamp))

      enriched.push(enrichedEntry)
    }

    return enriched
  } catch (error) {
    console.error('Failed to enrich audit trail:', error)
    return auditTrail // Return original if enrichment fails
  }
}

/**
 * Format action type for human-readable display
 */
function formatActionType(actionType: string): string {
  const actionMap: Record<string, string> = {
    'create_order': 'Order Created',
    'assign_order': 'Order Assigned',
    'queue_order': 'Order Queued',
    'update_order_status': 'Status Updated',
    'cancel_order': 'Order Cancelled',
    'pickup_timeout': 'Pickup Timeout',
    'reassign_order': 'Order Reassigned',
    'login': 'User Login',
    'logout': 'User Logout',
    'update_config': 'Configuration Updated',
    'view_logs': 'Logs Viewed'
  }

  return actionMap[actionType] || actionType.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())
}

/**
 * Calculate human-readable time ago
 */
function getTimeAgo(date: Date): string {
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMins / 60)
  const diffDays = Math.floor(diffHours / 24)

  if (diffMins < 1) return 'Just now'
  if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`
  if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`
  if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`
  
  return date.toLocaleDateString()
}