import bcrypt from "bcryptjs"
import jwt from "jsonwebtoken"
import { query } from "./database"

const JWT_SECRET = process.env.JWT_SECRET || "your-secret-key-change-in-production"

export interface User {
  id: number
  username: string
  email: string
  role: string
  full_name: string
  phone?: string
  store_id?: number
  status: string
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10)
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash)
}

export function generateToken(user: User): string {
  return jwt.sign(
    {
      id: user.id,
      username: user.username,
      role: user.role,
      store_id: user.store_id,
    },
    JWT_SECRET,
    { expiresIn: "24h" },
  )
}

export function verifyToken(token: string): any {
  try {
    return jwt.verify(token, JWT_SECRET)
  } catch (error) {
    throw new Error("Invalid token")
  }
}

export async function authenticateUser(
  username: string, 
  password: string, 
  ipAddress?: string, 
  userAgent?: string
): Promise<User | null> {
  try {
    const result = await query("SELECT * FROM users WHERE username = $1 AND status = $2", [username, "active"])

    if (result.rows.length === 0) {
      // Log failed login attempt
      await logAuthAttempt(username, 'login_failed', 'user_not_found', ipAddress, userAgent)
      return null
    }

    const user = result.rows[0]
    const isValidPassword = await verifyPassword(password, user.password_hash)

    if (!isValidPassword) {
      // Log failed login attempt
      await logAuthAttempt(username, 'login_failed', 'invalid_password', ipAddress, userAgent, user.id)
      return null
    }

    // Update last login
    await query("UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = $1", [user.id])

    // Log successful login
    await logAuthAttempt(username, 'login_success', 'authenticated', ipAddress, userAgent, user.id, user.role)

    // Return user without password hash
    const { password_hash, ...userWithoutPassword } = user
    return userWithoutPassword
  } catch (error) {
    console.error("Authentication error:", error)
    // Log system error
    await logAuthAttempt(username, 'login_error', 'system_error', ipAddress, userAgent)
    return null
  }
}

/**
 * Log authentication attempts for security auditing
 */
async function logAuthAttempt(
  username: string,
  actionType: string,
  result: string,
  ipAddress?: string,
  userAgent?: string,
  userId?: number,
  userRole?: string
) {
  try {
    await query(
      `INSERT INTO action_logs 
       (user_id, user_role, action_type, resource_type, resource_id, details, ip_address, user_agent, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, CURRENT_TIMESTAMP)`,
      [
        userId || 0, // Use 0 for failed attempts where user ID is unknown
        userRole || 'unknown',
        actionType,
        'auth',
        username,
        JSON.stringify({ result, username }),
        ipAddress || null,
        userAgent || null,
      ]
    )
  } catch (error) {
    console.error("Failed to log auth attempt:", error)
    // Don't throw error to prevent breaking authentication flow
  }
}

export async function getUserById(id: number): Promise<User | null> {
  try {
    const result = await query(
      "SELECT id, username, email, role, full_name, phone, store_id, status FROM users WHERE id = $1",
      [id],
    )

    return result.rows.length > 0 ? result.rows[0] : null
  } catch (error) {
    console.error("Get user error:", error)
    return null
  }
}

export function requireAuth(allowedRoles?: string[]) {
  return async (req: any, res: any, next: any) => {
    try {
      const token = req.headers.authorization?.replace("Bearer ", "")

      if (!token) {
        return res.status(401).json({ error: "No token provided" })
      }

      const decoded = verifyToken(token)
      const user = await getUserById(decoded.id)

      if (!user) {
        return res.status(401).json({ error: "User not found" })
      }

      if (allowedRoles && !allowedRoles.includes(user.role)) {
        return res.status(403).json({ error: "Insufficient permissions" })
      }

      req.user = user
      next()
    } catch (error) {
      return res.status(401).json({ error: "Invalid token" })
    }
  }
}
