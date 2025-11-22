import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/database';
import { verifyToken } from '@/lib/auth';

// GET /api/settings - Get store settings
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
    const settingKey = searchParams.get('settingKey');

    // Permission check: OTL can access their store, Regional/Admin can access any store
    if (user.role === 'otl' && user.storeId && storeId && parseInt(storeId) !== user.storeId) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    if (user.role === 'controller' || user.role === 'rider') {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }

    let queryText = `
      SELECT ss.*, s.name as store_name, u.full_name as updated_by_name
      FROM store_settings ss
      JOIN stores s ON ss.store_id = s.id
      LEFT JOIN users u ON ss.updated_by = u.id
      WHERE 1=1
    `;
    const params: any[] = [];

    if (storeId) {
      queryText += ` AND ss.store_id = $${params.length + 1}`;
      params.push(parseInt(storeId));
    }

    if (settingKey) {
      queryText += ` AND ss.setting_key = $${params.length + 1}`;
      params.push(settingKey);
    }

    // If OTL, restrict to their store
    if (user.role === 'otl' && user.storeId) {
      queryText += ` AND ss.store_id = $${params.length + 1}`;
      params.push(user.storeId);
    }

    queryText += ` ORDER BY ss.store_id, ss.setting_key`;

    const result = await query(queryText, params);

    return NextResponse.json({
      success: true,
      data: {
        settings: result.rows,
        totalCount: result.rows.length
      }
    });

  } catch (error) {
    console.error('Error fetching settings:', error);
    return NextResponse.json(
      { error: 'Failed to fetch settings' },
      { status: 500 }
    );
  }
}