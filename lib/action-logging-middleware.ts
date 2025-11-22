import { type NextRequest, NextResponse } from "next/server"
import { verifyToken, getUserById, User } from "./auth"
import { actionLoggingService } from "./action-logging"
import { getRequestContext, sanitizeRequestBody, createActionDetails } from "./request-utils"

export interface ActionLoggingOptions {
  actionType?: string
  resourceType?: string
  resourceIdExtractor?: (request: NextRequest, user: User) => string | undefined
  skipLogging?: boolean
  logRequestBody?: boolean
  logResponseBody?: boolean
}

/**
 * Middleware wrapper for automatic action logging
 */
export function withActionLogging(
  handler: (request: NextRequest, user: User) => Promise<NextResponse>,
  options: ActionLoggingOptions = {}
) {
  return async (request: NextRequest): Promise<NextResponse> => {
    const startTime = Date.now()
    let user: User | null = null
    let response: NextResponse
    let error: Error | null = null

    try {
      // Extract user from token
      const token = request.headers.get("authorization")?.replace("Bearer ", "")
      
      if (token) {
        try {
          const decoded = verifyToken(token)
          user = await getUserById(decoded.id)
        } catch (tokenError) {
          // Token verification failed, but we still want to log the attempt
          console.warn("Token verification failed in action logging middleware:", tokenError)
        }
      }

      // Execute the main handler
      response = await handler(request, user!)
      
    } catch (handlerError) {
      error = handlerError as Error
      console.error("Handler error in action logging middleware:", handlerError)
      
      // Create error response
      response = NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      )
    }

    // Log the action if not explicitly skipped and user is available
    if (!options.skipLogging && user) {
      try {
        await logAction(request, user, response, options, error, startTime)
      } catch (loggingError) {
        console.error("Failed to log action:", loggingError)
        // Don't fail the request due to logging errors
      }
    }

    return response
  }
}

/**
 * Log the action with all relevant details
 */
async function logAction(
  request: NextRequest,
  user: User,
  response: NextResponse,
  options: ActionLoggingOptions,
  error: Error | null,
  startTime: number
): Promise<void> {
  const context = getRequestContext(request)
  const duration = Date.now() - startTime
  
  // Determine action type
  const actionType = options.actionType || `${request.method.toLowerCase()}_${getEndpointName(request.url)}`
  
  // Extract resource ID if extractor provided
  const resourceId = options.resourceIdExtractor 
    ? options.resourceIdExtractor(request, user)
    : extractResourceIdFromUrl(request.url)

  // Prepare action details
  const details: Record<string, any> = {
    ...createActionDetails(request),
    duration,
    status: response.status,
    success: response.status < 400 && !error,
  }

  // Add request body if enabled
  if (options.logRequestBody) {
    try {
      const body = await request.clone().json()
      details.requestBody = sanitizeRequestBody(body)
    } catch {
      // Request body might not be JSON or might be empty
    }
  }

  // Add response body if enabled and response is JSON
  if (options.logResponseBody && response.headers.get("content-type")?.includes("application/json")) {
    try {
      const responseClone = response.clone()
      const responseBody = await responseClone.json()
      details.responseBody = sanitizeRequestBody(responseBody)
    } catch {
      // Response might not be JSON
    }
  }

  // Add error details if present
  if (error) {
    details.error = {
      message: error.message,
      name: error.name,
      stack: error.stack,
    }
  }

  // Log the action
  await actionLoggingService.logAction({
    userId: user.id,
    userRole: user.role,
    actionType,
    resourceType: options.resourceType,
    resourceId,
    details,
    ipAddress: context.ipAddress,
    userAgent: context.userAgent,
  })
}

/**
 * Extract endpoint name from URL for action type
 */
function getEndpointName(url: string): string {
  try {
    const urlObj = new URL(url)
    const pathParts = urlObj.pathname.split("/").filter(Boolean)
    
    // Remove 'api' from the path if present
    if (pathParts[0] === "api") {
      pathParts.shift()
    }
    
    // Join remaining parts with underscores
    return pathParts.join("_") || "unknown"
  } catch {
    return "unknown"
  }
}

/**
 * Extract resource ID from URL path
 */
function extractResourceIdFromUrl(url: string): string | undefined {
  try {
    const urlObj = new URL(url)
    const pathParts = urlObj.pathname.split("/").filter(Boolean)
    
    // Look for numeric IDs in the path
    for (const part of pathParts) {
      if (/^\d+$/.test(part)) {
        return part
      }
    }
    
    return undefined
  } catch {
    return undefined
  }
}

/**
 * Middleware for authentication with automatic action logging
 */
export function requireAuthWithLogging(
  allowedRoles?: string[],
  loggingOptions: ActionLoggingOptions = {}
) {
  return (handler: (request: NextRequest, user: User) => Promise<NextResponse>) => {
    return withActionLogging(async (request: NextRequest, user: User) => {
      // Check if user is authenticated
      if (!user) {
        // Log failed authentication attempt
        const context = getRequestContext(request)
        await actionLoggingService.logAction({
          userId: 0, // Use 0 for unauthenticated attempts
          userRole: "unauthenticated",
          actionType: "auth_failed",
          resourceType: "auth",
          details: {
            reason: "no_token",
            ...createActionDetails(request),
          },
          ipAddress: context.ipAddress,
          userAgent: context.userAgent,
        })
        
        return NextResponse.json({ error: "Authentication required" }, { status: 401 })
      }

      // Check role permissions
      if (allowedRoles && !allowedRoles.includes(user.role)) {
        // Log authorization failure
        await actionLoggingService.logAction({
          userId: user.id,
          userRole: user.role,
          actionType: "auth_forbidden",
          resourceType: "auth",
          details: {
            reason: "insufficient_permissions",
            requiredRoles: allowedRoles,
            userRole: user.role,
            ...createActionDetails(request),
          },
          ipAddress: getRequestContext(request).ipAddress,
          userAgent: getRequestContext(request).userAgent,
        })
        
        return NextResponse.json({ error: "Insufficient permissions" }, { status: 403 })
      }

      // Execute the handler
      return handler(request, user)
    }, loggingOptions)
  }
}