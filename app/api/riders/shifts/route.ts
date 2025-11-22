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

    if (!user || user.role !== "rider") {
      return NextResponse.json({ error: "Access denied" }, { status: 403 })
    }

    // Get available shifts for the rider's store
    const shiftsResult = await query(
      `
      SELECT s.*, 
             COALESCE(rs.status, 'available') as assignment_status,
             rs.week_start_date
      FROM shifts s
      LEFT JOIN rider_shifts rs ON s.id = rs.shift_id 
        AND rs.rider_id = $1 
        AND rs.week_start_date = date_trunc('week', CURRENT_DATE + INTERVAL '1 week')
      WHERE s.store_id = $2
      ORDER BY s.day_of_week, s.start_time
    `,
      [user.id, user.store_id],
    )

    return NextResponse.json({ shifts: shiftsResult.rows })
  } catch (error) {
    console.error("Get shifts error:", error)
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

    if (!user || user.role !== "rider") {
      return NextResponse.json({ error: "Access denied" }, { status: 403 })
    }

    const { shiftIds } = await request.json()

    if (!Array.isArray(shiftIds) || shiftIds.length !== 5) {
      return NextResponse.json({ error: "Must select exactly 5 shifts" }, { status: 400 })
    }

    // Check weekend requirement (Saturday = 6, Sunday = 0)
    const shiftsResult = await query(
      `
      SELECT day_of_week FROM shifts WHERE id = ANY($1)
    `,
      [shiftIds],
    )

    const dayOfWeeks = shiftsResult.rows.map((row) => row.day_of_week)
    const hasWeekend = dayOfWeeks.includes(0) || dayOfWeeks.includes(6)

    if (!hasWeekend) {
      return NextResponse.json(
        {
          error: "Must include at least one weekend shift (Saturday or Sunday)",
        },
        { status: 400 },
      )
    }

    // Get next week's start date
    const nextWeekStart = new Date()
    nextWeekStart.setDate(nextWeekStart.getDate() + (7 - nextWeekStart.getDay()))
    nextWeekStart.setHours(0, 0, 0, 0)

    // Clear existing assignments for next week
    await query(
      `
      DELETE FROM rider_shifts 
      WHERE rider_id = $1 AND week_start_date = $2
    `,
      [user.id, nextWeekStart],
    )

    // Insert new shift assignments
    for (const shiftId of shiftIds) {
      await query(
        `
        INSERT INTO rider_shifts (rider_id, shift_id, week_start_date)
        VALUES ($1, $2, $3)
      `,
        [user.id, shiftId, nextWeekStart],
      )
    }

    return NextResponse.json({ success: true, message: "Shifts assigned successfully" })
  } catch (error) {
    console.error("Assign shifts error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
