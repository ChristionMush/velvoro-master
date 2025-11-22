import { type NextRequest, NextResponse } from "next/server"
import { requireAuthWithLogging } from "@/lib/action-logging-middleware"
import { actionLoggingService } from "@/lib/action-logging"

export const POST = requireAuthWithLogging(
  undefined, // All authenticated users can logout
  {
    actionType: 'LOGOUT',
    resourceType: 'auth',
    skipLogging: true, // We'll handle logging manually for better control
  }
)(async (request: NextRequest, user) => {
  try {
    // Log the logout action
    const ipAddress = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown'
    const userAgent = request.headers.get('user-agent') || 'unknown'
    
    await actionLoggingService.logAuthAction(
      user.id,
      user.role,
      'logout',
      {
        username: user.username,
        logoutTime: new Date().toISOString()
      },
      ipAddress,
      userAgent
    )

    return NextResponse.json({
      success: true,
      message: 'Logged out successfully'
    })
  } catch (error) {
    console.error('Logout error:', error)
    return NextResponse.json({
      success: false,
      error: 'Logout failed'
    }, { status: 500 })
  }
})