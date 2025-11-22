// WebSocket API route for real-time notifications
// This file sets up the WebSocket endpoint but the actual WebSocket server
// is initialized in the main server configuration

import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  // WebSocket upgrade is handled by the WebSocket server
  // This endpoint provides information about the WebSocket service
  return NextResponse.json({
    success: true,
    message: 'WebSocket notifications service is available at /api/ws/notifications',
    instructions: {
      connection: 'Connect using WebSocket with authentication token',
      authentication: 'Include token as query parameter: ?token=your_jwt_token',
      messageTypes: [
        'pickup_alert - Real-time pickup timeout alerts',
        'order_status_change - Order status updates',
        'rider_update - Rider recommendation updates',
        'connection_status - Connection status messages'
      ],
      subscriptions: [
        'pickup_alerts:store:{storeId} - Store-specific pickup alerts',
        'order_status:store:{storeId} - Store-specific order updates',
        'rider_updates:store:{storeId} - Store-specific rider updates',
        'pickup_alerts:otl - OTL-level pickup alerts',
        'order_status:otl - OTL-level order updates',
        'pickup_alerts:all - All pickup alerts (admin only)',
        'order_status:all - All order updates (admin only)'
      ]
    }
  });
}

export async function POST(request: NextRequest) {
  return NextResponse.json({
    success: false,
    error: 'WebSocket connections must be established using WebSocket protocol, not HTTP POST'
  }, { status: 400 });
}