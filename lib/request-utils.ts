import { type NextRequest } from "next/server"
import { User } from "./auth"

export interface RequestContext {
  ipAddress?: string
  userAgent?: string
  method: string
  url: string
  timestamp: Date
}

/**
 * Extract IP address from Next.js request
 */
export function getClientIP(request: NextRequest): string | undefined {
  // Check various headers for IP address
  const forwarded = request.headers.get("x-forwarded-for")
  const realIP = request.headers.get("x-real-ip")
  const cfConnectingIP = request.headers.get("cf-connecting-ip")
  
  if (forwarded) {
    // x-forwarded-for can contain multiple IPs, take the first one
    return forwarded.split(",")[0].trim()
  }
  
  if (realIP) {
    return realIP
  }
  
  if (cfConnectingIP) {
    return cfConnectingIP
  }
  
  // Fallback to connection remote address (may not be available in serverless)
  return undefined
}

/**
 * Extract user agent from request
 */
export function getUserAgent(request: NextRequest): string | undefined {
  return request.headers.get("user-agent") || undefined
}

/**
 * Extract full request context
 */
export function getRequestContext(request: NextRequest): RequestContext {
  return {
    ipAddress: getClientIP(request),
    userAgent: getUserAgent(request),
    method: request.method,
    url: request.url,
    timestamp: new Date(),
  }
}

/**
 * Extract user context from authenticated request
 */
export function getUserContext(user: User): {
  userId: number
  userRole: string
  storeId?: number
} {
  return {
    userId: user.id,
    userRole: user.role,
    storeId: user.store_id,
  }
}

/**
 * Sanitize request body for logging (remove sensitive data)
 */
export function sanitizeRequestBody(body: any, visited = new WeakSet()): any {
  if (!body || typeof body !== "object") {
    return body
  }

  // Prevent circular references
  if (visited.has(body)) {
    return "[CIRCULAR_REFERENCE]"
  }
  visited.add(body)

  const sensitiveFields = [
    "password",
    "password_hash",
    "token",
    "secret",
    "key",
    "authorization",
    "credit_card",
    "ssn",
    "social_security",
  ]

  // Handle arrays
  if (Array.isArray(body)) {
    return body.map(item => sanitizeRequestBody(item, visited))
  }

  const sanitized = { ...body }

  for (const field of sensitiveFields) {
    if (field in sanitized) {
      sanitized[field] = "[REDACTED]"
    }
  }

  // Recursively sanitize nested objects
  for (const key in sanitized) {
    if (typeof sanitized[key] === "object" && sanitized[key] !== null) {
      sanitized[key] = sanitizeRequestBody(sanitized[key], visited)
    }
  }

  return sanitized
}

/**
 * Create action details object from request
 */
export function createActionDetails(
  request: NextRequest,
  additionalDetails?: Record<string, any>
): Record<string, any> {
  const context = getRequestContext(request)
  
  return {
    method: context.method,
    url: context.url,
    timestamp: context.timestamp,
    ...additionalDetails,
  }
}