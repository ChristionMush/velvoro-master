import { type NextRequest, NextResponse } from "next/server"
import { requireAuthWithLogging } from "@/lib/action-logging-middleware"
import { actionLoggingService } from "@/lib/action-logging"

export const POST = requireAuthWithLogging(
  ['controller', 'otl', 'regional_manager', 'central_admin'],
  {
    actionType: 'CREATE_ACTION_LOG',
    resourceType: 'log',
    logRequestBody: true,
  }
)(async (request: NextRequest, user) => {
  try {
    const body = await request.json()
    const { actionType, resourceType, resourceId, details } = body

    // Log the action using the service
    await actionLoggingService.logAction({
      userId: user.id,
      userRole: user.role,
      actionType,
      resourceType,
      resourceId,
      details,
    })

    return NextResponse.json({
      success: true,
      message: 'Action logged successfully',
    })
  } catch (error) {
    console.error('Failed to create action log:', error)
    return NextResponse.json(
      { error: 'Failed to create action log' },
      { status: 500 }
    )
  }
})