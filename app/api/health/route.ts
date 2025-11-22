import { NextResponse } from "next/server"
import { healthCheck } from "@/lib/database"

export async function GET() {
  try {
    const dbHealth = await healthCheck()

    return NextResponse.json({
      status: "healthy",
      timestamp: new Date().toISOString(),
      database: dbHealth,
      version: "2.1.0",
    })
  } catch (error) {
    return NextResponse.json(
      {
        status: "unhealthy",
        timestamp: new Date().toISOString(),
        error: error.message,
      },
      { status: 503 },
    )
  }
}
