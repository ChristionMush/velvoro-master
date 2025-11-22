import { type NextRequest, NextResponse } from "next/server"
import { verifyToken, getUserById } from "@/lib/auth"
import { notificationPreferencesService } from "@/lib/services/notification-preferences-service"
import { actionLoggingService } from "@/lib/action-logging"
import { ApiResponse } from "@/lib/types/order"

interface PreferencesResponse extends ApiResponse {
  data?: any;
}

export async function GET(request: NextRequest) {
  try {
    const token = request.headers.get("authorization")?.replace("Bearer ", "")
    if (!token) {
      return NextResponse.json({ 
        success: false, 
        error: "Unauthorized" 
      } as PreferencesResponse, { status: 401 })
    }

    const decoded = verifyToken(token)
    const user = await getUserById(decoded.id)

    if (!user || !["controller", "otl", "admin"].includes(user.role)) {
      return NextResponse.json({ 
        success: false, 
        error: "Access denied" 
      } as PreferencesResponse, { status: 403 })
    }

    // Get user's notification preferences
    const preferences = await notificationPreferencesService.getUserPreferences(user.id)

    // Log the request
    const ipAddress = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown'
    const userAgent = request.headers.get('user-agent') || 'unknown'
    
    await actionLoggingService.logAction({
      userId: user.id,
      userRole: user.role,
      actionType: 'get_notification_preferences',
      resourceType: 'notification_preferences',
      details: {},
      ipAddress,
      userAgent
    })

    const response: PreferencesResponse = {
      success: true,
      data: {
        preferences,
        userId: user.id,
        userRole: user.role
      }
    }

    return NextResponse.json(response)
  } catch (error) {
    console.error("Get notification preferences error:", error)
    
    return NextResponse.json({
      success: false,
      error: "Internal server error"
    } as PreferencesResponse, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const token = request.headers.get("authorization")?.replace("Bearer ", "")
    if (!token) {
      return NextResponse.json({ 
        success: false, 
        error: "Unauthorized" 
      } as PreferencesResponse, { status: 401 })
    }

    const decoded = verifyToken(token)
    const user = await getUserById(decoded.id)

    if (!user || !["controller", "otl", "admin"].includes(user.role)) {
      return NextResponse.json({ 
        success: false, 
        error: "Access denied" 
      } as PreferencesResponse, { status: 403 })
    }

    const { preferences } = await request.json()

    if (!preferences) {
      return NextResponse.json({
        success: false,
        error: "Preferences data is required"
      } as PreferencesResponse, { status: 400 })
    }

    // Update user's notification preferences
    await notificationPreferencesService.updateUserPreferences(user.id, preferences)

    // Log the update
    const ipAddress = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown'
    const userAgent = request.headers.get('user-agent') || 'unknown'
    
    await actionLoggingService.logAction({
      userId: user.id,
      userRole: user.role,
      actionType: 'update_notification_preferences',
      resourceType: 'notification_preferences',
      details: {
        updatedPreferences: Object.keys(preferences)
      },
      ipAddress,
      userAgent
    })

    // Get updated preferences to return
    const updatedPreferences = await notificationPreferencesService.getUserPreferences(user.id)

    const response: PreferencesResponse = {
      success: true,
      message: "Notification preferences updated successfully",
      data: {
        preferences: updatedPreferences,
        userId: user.id
      }
    }

    return NextResponse.json(response)
  } catch (error) {
    console.error("Update notification preferences error:", error)
    
    if (error instanceof Error) {
      return NextResponse.json({
        success: false,
        error: error.message
      } as PreferencesResponse, { status: 400 })
    }

    return NextResponse.json({
      success: false,
      error: "Internal server error"
    } as PreferencesResponse, { status: 500 })
  }
}