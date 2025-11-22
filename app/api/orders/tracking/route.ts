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

    // Only OTLs, Regional Managers, and Admins can access live tracking
    if (!["otl", "regional", "admin"].includes(user.role)) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 })
    }

    let trackingQuery = ""
    let queryParams: any[] = []

    switch (user.role) {
      case "otl":
        trackingQuery = `
          SELECT 
            o.id, o.order_number, o.status, o.created_at, o.updated_at,
            o.customer_name, o.customer_address, o.parcel_count,
            o.estimated_delivery_time, o.actual_delivery_time,
            u1.full_name as rider_name, u1.id as rider_id,
            u2.full_name as secondary_rider_name, u2.id as secondary_rider_id,
            s.name as store_name, s.id as store_id,
            rt.latitude, rt.longitude, rt.timestamp as location_timestamp,
            rt.speed, rt.heading
          FROM orders o
          JOIN stores s ON o.store_id = s.id
          LEFT JOIN users u1 ON o.assigned_rider_id = u1.id
          LEFT JOIN users u2 ON o.secondary_rider_id = u2.id
          LEFT JOIN rider_tracking rt ON u1.id = rt.rider_id
          WHERE s.otl_id = $1 
            AND o.status IN ('pending', 'assigned', 'collecting', 'in_transit', 'delivered')
            AND o.created_at >= NOW() - INTERVAL '24 hours'
          ORDER BY o.created_at DESC
        `
        queryParams = [user.id]
        break

      case "regional":
      case "admin":
        trackingQuery = `
          SELECT 
            o.id, o.order_number, o.status, o.created_at, o.updated_at,
            o.customer_name, o.customer_address, o.parcel_count,
            o.estimated_delivery_time, o.actual_delivery_time,
            u1.full_name as rider_name, u1.id as rider_id,
            u2.full_name as secondary_rider_name, u2.id as secondary_rider_id,
            s.name as store_name, s.id as store_id,
            rt.latitude, rt.longitude, rt.timestamp as location_timestamp,
            rt.speed, rt.heading
          FROM orders o
          JOIN stores s ON o.store_id = s.id
          LEFT JOIN users u1 ON o.assigned_rider_id = u1.id
          LEFT JOIN users u2 ON o.secondary_rider_id = u2.id
          LEFT JOIN rider_tracking rt ON u1.id = rt.rider_id
          WHERE o.status IN ('pending', 'assigned', 'collecting', 'in_transit', 'delivered')
            AND o.created_at >= NOW() - INTERVAL '24 hours'
          ORDER BY o.created_at DESC
          LIMIT 100
        `
        break

      default:
        return NextResponse.json({ error: "Access denied" }, { status: 403 })
    }

    const result = await query(trackingQuery, queryParams)

    // Transform the data for the frontend
    const trackingData = result.rows.map((row) => ({
      id: row.id,
      orderNumber: row.order_number,
      status: row.status,
      customer: row.customer_name,
      address: row.customer_address,
      parcels: row.parcel_count,
      rider: row.rider_name,
      riderId: row.rider_id,
      secondaryRider: row.secondary_rider_name,
      secondaryRiderId: row.secondary_rider_id,
      store: row.store_name,
      storeId: row.store_id,
      location:
        row.latitude && row.longitude
          ? {
              lat: Number.parseFloat(row.latitude),
              lng: Number.parseFloat(row.longitude),
              timestamp: row.location_timestamp,
              speed: row.speed,
              heading: row.heading,
            }
          : null,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      estimatedDeliveryTime: row.estimated_delivery_time,
      actualDeliveryTime: row.actual_delivery_time,
    }))

    return NextResponse.json({
      success: true,
      orders: trackingData,
      totalCount: trackingData.length,
    })
  } catch (error) {
    console.error("Tracking data error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

// Update rider location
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

    const { latitude, longitude, speed, heading } = await request.json()

    if (!latitude || !longitude) {
      return NextResponse.json({ error: "Location coordinates required" }, { status: 400 })
    }

    // Update rider's current location
    await query(
      `
      INSERT INTO rider_tracking (rider_id, latitude, longitude, speed, heading, timestamp)
      VALUES ($1, $2, $3, $4, $5, NOW())
      ON CONFLICT (rider_id) 
      DO UPDATE SET 
        latitude = EXCLUDED.latitude,
        longitude = EXCLUDED.longitude,
        speed = EXCLUDED.speed,
        heading = EXCLUDED.heading,
        timestamp = EXCLUDED.timestamp
    `,
      [user.id, latitude, longitude, speed || 0, heading || 0],
    )

    return NextResponse.json({
      success: true,
      message: "Location updated successfully",
    })
  } catch (error) {
    console.error("Location update error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
