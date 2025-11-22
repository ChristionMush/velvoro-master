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

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    const { searchParams } = new URL(request.url)
    const period = searchParams.get("period") || "week"
    const riderId = searchParams.get("rider_id")

    let performanceQuery = ""
    let queryParams: any[] = []

    switch (user.role) {
      case "rider":
        performanceQuery = `
          SELECT pm.*, u.full_name as rider_name, s.name as store_name
          FROM performance_metrics pm
          JOIN users u ON pm.rider_id = u.id
          JOIN stores s ON pm.store_id = s.id
          WHERE pm.rider_id = $1
          AND pm.date >= CURRENT_DATE - INTERVAL '${period === "month" ? "30" : "7"} days'
          ORDER BY pm.date DESC
        `
        queryParams = [user.id]
        break

      case "controller":
        performanceQuery = `
          SELECT pm.*, u.full_name as rider_name, s.name as store_name
          FROM performance_metrics pm
          JOIN users u ON pm.rider_id = u.id
          JOIN stores s ON pm.store_id = s.id
          WHERE pm.store_id = $1
          AND pm.date >= CURRENT_DATE - INTERVAL '${period === "month" ? "30" : "7"} days'
          ORDER BY pm.date DESC, pm.store_otd_score DESC
        `
        queryParams = [user.store_id]
        break

      case "otl":
        performanceQuery = `
          SELECT pm.*, u.full_name as rider_name, s.name as store_name
          FROM performance_metrics pm
          JOIN users u ON pm.rider_id = u.id
          JOIN stores s ON pm.store_id = s.id
          WHERE s.otl_id = $1
          AND pm.date >= CURRENT_DATE - INTERVAL '${period === "month" ? "30" : "7"} days'
          ORDER BY pm.date DESC, s.name, pm.store_otd_score DESC
        `
        queryParams = [user.id]
        break

      case "regional":
      case "admin":
        let baseQuery = `
          SELECT pm.*, u.full_name as rider_name, s.name as store_name
          FROM performance_metrics pm
          JOIN users u ON pm.rider_id = u.id
          JOIN stores s ON pm.store_id = s.id
          WHERE pm.date >= CURRENT_DATE - INTERVAL '${period === "month" ? "30" : "7"} days'
        `

        if (riderId) {
          baseQuery += " AND pm.rider_id = $1"
          queryParams = [riderId]
        }

        performanceQuery = baseQuery + " ORDER BY pm.date DESC, s.name, pm.store_otd_score DESC LIMIT 100"
        break

      default:
        return NextResponse.json({ error: "Access denied" }, { status: 403 })
    }

    const result = await query(performanceQuery, queryParams)

    // Calculate summary statistics
    const metrics = result.rows
    const summary = {
      total_orders: metrics.reduce((sum, m) => sum + (m.orders_completed || 0), 0),
      avg_store_otd:
        metrics.length > 0 ? metrics.reduce((sum, m) => sum + (m.store_otd_score || 0), 0) / metrics.length : 0,
      avg_velvoro_otd:
        metrics.length > 0 ? metrics.reduce((sum, m) => sum + (m.velvoro_otd_score || 0), 0) / metrics.length : 0,
      avg_customer_rating:
        metrics.length > 0 ? metrics.reduce((sum, m) => sum + (m.customer_rating || 0), 0) / metrics.length : 0,
      total_cancellations: metrics.reduce((sum, m) => sum + (m.orders_cancelled || 0), 0),
    }

    return NextResponse.json({
      performance: result.rows,
      summary,
      period,
    })
  } catch (error) {
    console.error("Get performance error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
