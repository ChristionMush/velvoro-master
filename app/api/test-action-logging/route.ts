import { type NextRequest, NextResponse } from "next/server"
import { requireAuthWithLogging } from "@/lib/action-logging-middleware"

export const POST = requireAuthWithLogging(
  ['controller', 'otl', 'regional_manager', 'central_admin'],
  {
    actionType: 'TEST_ACTION_LOGGING',
    resourceType: 'test',
    logRequestBody: true,
    logResponseBody: true,
  }
)(async (request: NextRequest, user) => {
  try {
    const body = await request.json()
    
    return NextResponse.json({
      success: true,
      message: 'Action logging test successful',
      user: {
        id: user.id,
        username: user.username,
        role: user.role,
      },
      receivedData: body,
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    console.error('Test action logging error:', error)
    return NextResponse.json(
      { error: 'Test failed' },
      { status: 500 }
    )
  }
})