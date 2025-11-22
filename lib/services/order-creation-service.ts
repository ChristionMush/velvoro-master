// OrderCreationService - Core business logic for order creation and management

import { query, transaction } from '../database';
import { 
  Order, 
  OrderFormData, 
  RiderRecommendation, 
  User, 
  AssignmentType,
  OrderCreationResponse,
  RiderRecommendationResponse
} from '../types/order';
import { validateOrderFormData, sanitizeOrderFormData } from '../validation/order-validation';
import { realTimeNotificationService } from './real-time-notification-service';

export class OrderCreationService {
  /**
   * Creates a new order with all required data and business logic
   */
  async createOrder(orderData: OrderFormData, creatorId: number): Promise<Order> {
    // Sanitize and validate input data
    const sanitizedData = sanitizeOrderFormData(orderData);
    const validation = validateOrderFormData(sanitizedData);
    
    if (!validation.isValid) {
      throw new Error(`Validation failed: ${validation.errors.map(e => e.message).join(', ')}`);
    }

    // Verify creator exists and has permission
    const creator = await this.getUserById(creatorId);
    if (!creator || !['controller', 'otl', 'admin'].includes(creator.role)) {
      throw new Error('Unauthorized: User does not have permission to create orders');
    }

    // Determine store ID based on creator role
    let storeId: number;
    if (creator.role === 'controller' && creator.storeId) {
      storeId = creator.storeId;
    } else if (creator.role === 'otl') {
      // For OTL, we need to get one of their stores (for now, get the first one)
      const storeResult = await query(
        'SELECT id FROM stores WHERE otl_id = $1 LIMIT 1',
        [creator.id]
      );
      if (storeResult.rows.length === 0) {
        throw new Error('No store found for OTL user');
      }
      storeId = storeResult.rows[0].id;
    } else if (creator.role === 'admin') {
      // For admin, we need a store ID to be provided or use a default
      // For now, we'll require the admin to have a store association
      if (!creator.storeId) {
        throw new Error('Admin user must have a store association to create orders');
      }
      storeId = creator.storeId;
    } else {
      throw new Error('Invalid user role for order creation');
    }

    return await transaction(async (client) => {
      // Generate unique order number
      const orderNumber = `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 4).toUpperCase()}`;

      // Generate QR codes for parcels
      const qrCodes = Array.from(
        { length: sanitizedData.parcelCount! },
        (_, i) => `QR${Date.now()}${String(i + 1).padStart(3, '0')}`
      );

      // Generate enter code from customer phone (last 4 digits)
      const phoneDigits = sanitizedData.customerPhone!.replace(/\D/g, '');
      const enterCode = phoneDigits.slice(-4).padStart(4, '0');

      // Insert order into database
      const orderResult = await client.query(`
        INSERT INTO orders (
          order_number, store_id, customer_name, customer_phone, 
          customer_address, special_notes, parcel_count, qr_codes, 
          alerts, enter_code, status, title, description, pickup_location,
          qr_code_visible, customer_delivery_code, created_by, created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, CURRENT_TIMESTAMP)
        RETURNING *
      `, [
        orderNumber,
        storeId,
        sanitizedData.customerName,
        sanitizedData.customerPhone,
        sanitizedData.deliveryLocation, // Using deliveryLocation as customer_address
        sanitizedData.specialNotes || null,
        sanitizedData.parcelCount,
        JSON.stringify(qrCodes),
        JSON.stringify(sanitizedData.alerts || []),
        enterCode,
        'pending',
        sanitizedData.title,
        sanitizedData.description,
        sanitizedData.pickupLocation,
        sanitizedData.qrCodeVisible,
        sanitizedData.customerDeliveryCode || null,
        creatorId
      ]);

      const order = orderResult.rows[0];

      // Handle assignment based on type
      if (sanitizedData.assignmentType === 'manual' && sanitizedData.selectedRiderId) {
        await this.assignOrderToRider(order.id, sanitizedData.selectedRiderId, client);
        order.assigned_rider_id = sanitizedData.selectedRiderId;
        order.assigned_at = new Date();
      } else if (sanitizedData.assignmentType === 'automatic') {
        await this.queueForAutoAssignment(order.id, client);
      }

      return this.mapDatabaseOrderToOrder(order);
    });
  }

  /**
   * Assigns an order to a specific rider
   */
  async assignOrderToRider(orderId: number, riderId: number, client?: any): Promise<void> {
    const dbClient = client || { query };

    // Verify rider exists and is available
    const rider = await this.getRiderById(riderId);
    if (!rider) {
      throw new Error('Rider not found');
    }

    if (rider.status !== 'active') {
      throw new Error('Rider is not active');
    }

    // Check if rider is available (not overloaded with orders)
    const activeOrdersResult = await dbClient.query(
      `SELECT COUNT(*) as count FROM orders 
       WHERE assigned_rider_id = $1 AND status IN ('assigned', 'collected', 'in_transit')`,
      [riderId]
    );

    const activeOrdersCount = parseInt(activeOrdersResult.rows[0].count);
    if (activeOrdersCount >= 10) { // Max 10 active orders per rider
      throw new Error('Rider has reached maximum active orders limit');
    }

    // Update order with rider assignment
    await dbClient.query(
      `UPDATE orders 
       SET assigned_rider_id = $1, assigned_at = CURRENT_TIMESTAMP, status = 'assigned'
       WHERE id = $2`,
      [riderId, orderId]
    );
  }

  /**
   * Queues an order for automatic system assignment
   */
  async queueForAutoAssignment(orderId: number, client?: any): Promise<void> {
    const dbClient = client || { query };

    // Update order status to indicate it's queued for auto-assignment
    await dbClient.query(
      `UPDATE orders 
       SET status = 'pending', assigned_at = NULL, assigned_rider_id = NULL
       WHERE id = $1`,
      [orderId]
    );

    // In a real system, this would trigger the auto-assignment algorithm
    // For now, we'll just mark it as queued
    console.log(`Order ${orderId} queued for automatic assignment`);
  }

  /**
   * Gets recommended riders based on proximity and performance
   */
  async getRecommendedRiders(pickupLocation: string, storeId?: number): Promise<RiderRecommendation[]> {
    // Get available riders for the store
    let ridersQuery = `
      SELECT u.id, u.full_name, u.status, u.store_id,
             COALESCE(pm.store_otd_score, 0) as otd_score,
             COALESCE(pm.orders_completed, 0) as orders_completed,
             COALESCE(pm.orders_cancelled, 0) as orders_cancelled
      FROM users u
      LEFT JOIN performance_metrics pm ON u.id = pm.rider_id 
        AND pm.date = CURRENT_DATE
      WHERE u.role = 'rider' AND u.status = 'active'
    `;
    
    const queryParams: any[] = [];
    
    if (storeId) {
      ridersQuery += ' AND u.store_id = $1';
      queryParams.push(storeId);
    }

    ridersQuery += ' ORDER BY pm.store_otd_score DESC NULLS LAST, pm.orders_completed DESC';

    const ridersResult = await query(ridersQuery, queryParams);
    const riders = ridersResult.rows;

    // Calculate recommendations with scoring
    const recommendations: RiderRecommendation[] = [];

    for (const rider of riders) {
      // Check current active orders
      const activeOrdersResult = await query(
        `SELECT COUNT(*) as count FROM orders 
         WHERE assigned_rider_id = $1 AND status IN ('assigned', 'collected', 'in_transit')`,
        [rider.id]
      );

      const activeOrdersCount = parseInt(activeOrdersResult.rows[0].count);
      const isAvailable = activeOrdersCount < 10; // Max 10 active orders

      if (!isAvailable) continue;

      // Calculate performance score
      const totalOrders = (rider.orders_completed || 0) + (rider.orders_cancelled || 0);
      const completionRate = totalOrders > 0 ? ((rider.orders_completed || 0) / totalOrders) * 100 : 100;
      const otdScore = rider.otd_score || 0;
      const performanceScore = Math.min(100, (completionRate + otdScore) / 2);

      // For proximity, we'll use a simplified calculation
      // In a real system, this would use actual GPS coordinates
      const proximityScore = Math.floor(Math.random() * 40) + 60; // Random score between 60-100

      // Calculate estimated arrival (simplified)
      const baseTime = 15; // Base 15 minutes
      const proximityFactor = (100 - proximityScore) * 0.3; // Up to 12 minutes based on proximity
      const estimatedMinutes = Math.ceil(baseTime + proximityFactor);
      const estimatedArrival = new Date(Date.now() + estimatedMinutes * 60000).toISOString();

      recommendations.push({
        riderId: rider.id,
        riderName: rider.full_name,
        proximityScore,
        otdScore: otdScore,
        performanceScore: Math.round(performanceScore),
        estimatedArrival,
        currentLocation: 'Location data not available', // Would be from GPS in real system
        isAvailable: true
      });
    }

    // Sort by combined score (proximity + performance + OTD)
    recommendations.sort((a, b) => {
      const scoreA = (a.proximityScore + a.performanceScore + a.otdScore) / 3;
      const scoreB = (b.proximityScore + b.performanceScore + b.otdScore) / 3;
      return scoreB - scoreA;
    });

    return recommendations.slice(0, 10); // Return top 10 recommendations
  }

  /**
   * Gets an order by ID with full details
   */
  async getOrderById(orderId: number): Promise<Order | null> {
    const result = await query(
      `SELECT o.*, s.name as store_name, u.full_name as rider_name
       FROM orders o
       LEFT JOIN stores s ON o.store_id = s.id
       LEFT JOIN users u ON o.assigned_rider_id = u.id
       WHERE o.id = $1`,
      [orderId]
    );

    if (result.rows.length === 0) {
      return null;
    }

    return this.mapDatabaseOrderToOrder(result.rows[0]);
  }

  /**
   * Updates order status
   */
  async updateOrderStatus(orderId: number, status: string, userId: number): Promise<void> {
    const validStatuses = ['pending', 'assigned', 'collected', 'in_transit', 'delivered', 'returned', 'cancelled'];
    
    if (!validStatuses.includes(status)) {
      throw new Error(`Invalid status: ${status}`);
    }

    // Get current order details for notification
    const currentOrder = await this.getOrderById(orderId);
    if (!currentOrder) {
      throw new Error('Order not found');
    }

    const oldStatus = currentOrder.status;

    await query(
      `UPDATE orders SET status = $1 WHERE id = $2`,
      [status, orderId]
    );

    // Send real-time notification for status change
    if (oldStatus !== status) {
      await realTimeNotificationService.sendOrderStatusChange(
        orderId,
        currentOrder.orderNumber,
        oldStatus,
        status,
        currentOrder.storeId,
        currentOrder.assignedRiderId,
        undefined // rider name would need to be fetched if needed
      );
    }
  }

  /**
   * Gets orders for a specific store with filtering
   */
  async getOrdersForStore(storeId: number, status?: string, limit: number = 50): Promise<Order[]> {
    let ordersQuery = `
      SELECT o.*, u.full_name as rider_name
      FROM orders o
      LEFT JOIN users u ON o.assigned_rider_id = u.id
      WHERE o.store_id = $1
    `;
    
    const queryParams: any[] = [storeId];

    if (status) {
      ordersQuery += ' AND o.status = $2';
      queryParams.push(status);
    }

    ordersQuery += ' ORDER BY o.created_at DESC LIMIT $' + (queryParams.length + 1);
    queryParams.push(limit);

    const result = await query(ordersQuery, queryParams);
    return result.rows.map(row => this.mapDatabaseOrderToOrder(row));
  }

  // Private helper methods

  private async getUserById(userId: number): Promise<User | null> {
    const result = await query(
      'SELECT * FROM users WHERE id = $1',
      [userId]
    );

    if (result.rows.length === 0) {
      return null;
    }

    const user = result.rows[0];
    return {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
      fullName: user.full_name,
      phone: user.phone,
      status: user.status,
      storeId: user.store_id,
      createdAt: user.created_at,
      lastLogin: user.last_login
    };
  }

  private async getRiderById(riderId: number): Promise<User | null> {
    const result = await query(
      'SELECT * FROM users WHERE id = $1 AND role = $2',
      [riderId, 'rider']
    );

    if (result.rows.length === 0) {
      return null;
    }

    const rider = result.rows[0];
    return {
      id: rider.id,
      username: rider.username,
      email: rider.email,
      role: rider.role,
      fullName: rider.full_name,
      phone: rider.phone,
      status: rider.status,
      storeId: rider.store_id,
      createdAt: rider.created_at,
      lastLogin: rider.last_login
    };
  }

  private mapDatabaseOrderToOrder(dbOrder: any): Order {
    return {
      id: dbOrder.id,
      orderNumber: dbOrder.order_number,
      storeId: dbOrder.store_id,
      customerName: dbOrder.customer_name,
      customerPhone: dbOrder.customer_phone,
      customerAddress: dbOrder.customer_address,
      specialNotes: dbOrder.special_notes,
      parcelCount: dbOrder.parcel_count,
      qrCodes: dbOrder.qr_codes ? JSON.parse(dbOrder.qr_codes) : [],
      alerts: dbOrder.alerts ? JSON.parse(dbOrder.alerts) : [],
      status: dbOrder.status,
      assignedRiderId: dbOrder.assigned_rider_id,
      secondaryRiderId: dbOrder.secondary_rider_id,
      createdAt: dbOrder.created_at,
      assignedAt: dbOrder.assigned_at,
      collectedAt: dbOrder.collected_at,
      deliveredAt: dbOrder.delivered_at,
      returnedAt: dbOrder.returned_at,
      estimatedDeliveryTime: dbOrder.estimated_delivery_time,
      enterCode: dbOrder.enter_code,
      title: dbOrder.title,
      description: dbOrder.description,
      pickupLocation: dbOrder.pickup_location,
      qrCodeVisible: dbOrder.qr_code_visible,
      customerDeliveryCode: dbOrder.customer_delivery_code,
      createdBy: dbOrder.created_by
    };
  }
}

// Export singleton instance
export const orderCreationService = new OrderCreationService();