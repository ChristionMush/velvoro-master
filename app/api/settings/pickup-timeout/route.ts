import { NextRequest, NextResponse } from 'next/server';
import { query, transaction } from '@/lib/database';
import { verifyToken } from '@/lib/auth';
import { logAction } from '@/lib/action-logging';

// GET /api/settings/pickup-timeout - Get pickup timeout settings
export async function GET(request: NextRequest) {
  try {
    const token = request.headers.get('authorization')?.replace('Bearer ', '');
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const user = await verifyToken(token);
    if (!user) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const storeId = searchParams.get('storeId');

    // Permission check
    if (user.role === 'controller' || user.role === 'rider') {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }

    let queryText = `
      SELECT ss.*, s.name as store_name, u.full_name as updated_by_name
      FROM store_settings ss
      JOIN stores s ON ss.store_id = s.id
      LEFT JOIN users u ON ss.updated_by = u.id
      WHERE ss.setting_key = 'pickup_timeout_minutes'
    `;
    const params: any[] = [];

    if (storeId) {
      queryText += ` AND ss.store_id = $${params.length + 1}`;
      params.push(parseInt(storeId));
    }

    // If OTL, restrict to their store
    if (user.role === 'otl' && user.storeId) {
      queryText += ` AND ss.store_id = $${params.length + 1}`;
      params.push(user.storeId);
    }

    queryText += ` ORDER BY s.name`;

    const result = await query(queryText, params);

    return NextResponse.json({
      success: true,
      data: {
        timeoutSettings: result.rows,
        totalCount: result.rows.length
      }
    });

  } catch (error) {
    console.error('Error fetching pickup timeout settings:', error);
    return NextResponse.json(
      { error: 'Failed to fetch pickup timeout settings' },
      { status: 500 }
    );
  }
}

// PUT /api/settings/pickup-timeout - Update pickup timeout setting
export async function PUT(request: NextRequest) {
  try {
    const token = request.headers.get('authorization')?.replace('Bearer ', '');
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const user = await verifyToken(token);
    if (!user) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    // Only OTL, Regional, and Admin can update timeout settings
    if (!['otl', 'regional', 'admin'].includes(user.role)) {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }

    const body = await request.json();
    const { storeId, timeoutMinutes } = body;

    // Validation
    if (!storeId || !timeoutMinutes) {
      return NextResponse.json({
        error: 'Store ID and timeout minutes are required',
        errors: [
          ...((!storeId) ? [{ field: 'storeId', message: 'Store ID is required', code: 'REQUIRED' }] : []),
          ...((!timeoutMinutes) ? [{ field: 'timeoutMinutes', message: 'Timeout minutes is required', code: 'REQUIRED' }] : [])
        ]
      }, { status: 400 });
    }

    // Validate timeout range (5-120 minutes)
    if (timeoutMinutes < 5 || timeoutMinutes > 120) {
      return NextResponse.json({
        error: 'Timeout must be between 5 and 120 minutes',
        errors: [{ field: 'timeoutMinutes', message: 'Timeout must be between 5 and 120 minutes', code: 'INVALID_RANGE' }]
      }, { status: 400 });
    }

    // Permission check: OTL can only update their own store
    if (user.role === 'otl' && user.storeId !== storeId) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    // Verify store exists
    const storeResult = await query('SELECT id, name FROM stores WHERE id = $1', [storeId]);
    if (storeResult.rows.length === 0) {
      return NextResponse.json({
        error: 'Store not found',
        errors: [{ field: 'storeId', message: 'Store not found', code: 'NOT_FOUND' }]
      }, { status: 404 });
    }

    const store = storeResult.rows[0];

    // Update or insert setting
    const result = await transaction(async (client) => {
      // Get current setting for logging
      const currentResult = await client.query(
        'SELECT setting_value FROM store_settings WHERE store_id = $1 AND setting_key = $2',
        [storeId, 'pickup_timeout_minutes']
      );

      const oldValue = currentResult.rows.length > 0 ? currentResult.rows[0].setting_value : null;

      // Upsert the setting
      const upsertResult = await client.query(`
        INSERT INTO store_settings (store_id, setting_key, setting_value, updated_by, updated_at)
        VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP)
        ON CONFLICT (store_id, setting_key)
        DO UPDATE SET 
          setting_value = EXCLUDED.setting_value,
          updated_by = EXCLUDED.updated_by,
          updated_at = CURRENT_TIMESTAMP
        RETURNING *
      `, [storeId, 'pickup_timeout_minutes', timeoutMinutes.toString(), user.id]);

      return { setting: upsertResult.rows[0], oldValue };
    });

    // Log the action
    await logAction({
      userId: user.id,
      userRole: user.role,
      actionType: 'UPDATE_PICKUP_TIMEOUT',
      resourceType: 'store_setting',
      resourceId: storeId.toString(),
      details: {
        settingKey: 'pickup_timeout_minutes',
        oldValue: result.oldValue,
        newValue: timeoutMinutes.toString(),
        storeName: store.name
      }
    });

    return NextResponse.json({
      success: true,
      data: {
        setting: result.setting,
        message: `Pickup timeout updated to ${timeoutMinutes} minutes for ${store.name}`
      }
    });

  } catch (error) {
    console.error('Error updating pickup timeout:', error);
    return NextResponse.json(
      { error: 'Failed to update pickup timeout setting' },
      { status: 500 }
    );
  }
}