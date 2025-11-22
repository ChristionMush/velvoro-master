import { type NextRequest, NextResponse } from "next/server"
import { verifyToken, getUserById } from "@/lib/auth"
import { query } from "@/lib/database"

export async function GET(request: NextRequest) {
  try {
    const token = request.headers.get("authorization")?.replace("Bearer ", "")
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const decoded = verifyToken(token)
    const user = await getUserById(decoded.id)

    if (!user || !["controller", "otl", "regional", "admin"].includes(user.role)) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 })
    }

    let violationsQuery = `
      SELECT v.*, 
             u1.full_name as rider_name,
             u2.full_name as secondary_rider_name,
             u3.full_name as reported_by_name,
             o.order_number
      FROM violations v
      LEFT JOIN users u1 ON v.rider_id = u1.id
      LEFT JOIN users u2 ON v.secondary_rider_id = u2.id
      LEFT JOIN users u3 ON v.reported_by = u3.id
      LEFT JOIN orders o ON v.order_id = o.id
    `

    let queryParams: any[] = []

    switch (user.role) {
      case "controller":
        violationsQuery += " WHERE u1.store_id = $1 OR u2.store_id = $1"
        queryParams = [user.store_id]
        break
      case "otl":
        violationsQuery += `
          WHERE EXISTS (
            SELECT 1 FROM stores s 
            WHERE s.otl_id = $1 
            AND (u1.store_id = s.id OR u2.store_id = s.id)
          )
        `
        queryParams = [user.id]
        break
    }

    violationsQuery += " ORDER BY v.created_at DESC LIMIT 50"

    const result = await query(violationsQuery, queryParams)
    return NextResponse.json({ violations: result.rows })
  } catch (error) {
    console.error("Get violations error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const token = request.headers.get("authorization")?.replace("Bearer ", "")
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const decoded = verifyToken(token)
    const user = await getUserById(decoded.id)

    if (!user || !["controller", "otl", "admin"].includes(user.role)) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 })
    }

    const violationData = await request.json()

    const result = await query(
      `
      INSERT INTO violations (
        violation_type, rider_id, secondary_rider_id, order_id,
        description, location, reported_by, severity
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *
    `,
      [
        violationData.violation_type,
        violationData.rider_id,
        violationData.secondary_rider_id || null,
        violationData.order_id || null,
        violationData.description,
        violationData.location ? `POINT(${violationData.location.lat}, ${violationData.location.lng})` : null,
        user.id,
        violationData.severity || "medium",
      ],
    )

    // Auto-create escalation for high severity violations
    if (violationData.severity === "high") {
      await query(
        `
        INSERT INTO escalations (
          escalation_type, description, requested_by, related_violation_id, priority
        ) VALUES ($1, $2, $3, $4, $5)
      `,
        [
          "violation_escalation",
          `High severity violation: ${violationData.violation_type}`,
          user.id,
          result.rows[0].id,
          "high",
        ],
      )
    }

    return NextResponse.json({
      success: true,
      violation: result.rows[0],
      message: "Violation reported successfully",
    })
  } catch (error) {
    console.error("Create violation error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
