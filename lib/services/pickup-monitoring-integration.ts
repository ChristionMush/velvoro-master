// Integration example showing how PickupMonitoringService works with OrderCreationService

import { orderCreationService } from './order-creation-service';
import { pickupMonitoringService } from './pickup-monitoring-service';
import { OrderFormData } from '../types/order';

/**
 * Example integration showing how pickup monitoring is automatically started
 * when orders are assigned to riders
 */
export class OrderCreationWithMonitoring {
  
  /**
   * Creates an order and automatically starts pickup monitoring if assigned to a rider
   */
  async createOrderWithMonitoring(orderData: OrderFormData, creatorId: number): Promise<void> {
    try {
      // Create the order using the existing service
      const order = await orderCreationService.createOrder(orderData, creatorId);
      
      console.log(`Order ${order.orderNumber} created successfully`);
      
      // If order was assigned to a rider, start pickup monitoring
      if (order.assignedRiderId && order.assignedAt) {
        await pickupMonitoringService.startPickupTimer(order.id);
        console.log(`Pickup monitoring started for order ${order.orderNumber}`);
      } else {
        console.log(`Order ${order.orderNumber} queued for auto-assignment - monitoring will start when assigned`);
      }
      
    } catch (error) {
      console.error('Error creating order with monitoring:', error);
      throw error;
    }
  }
  
  /**
   * Assigns an order to a rider and starts pickup monitoring
   */
  async assignOrderWithMonitoring(orderId: number, riderId: number): Promise<void> {
    try {
      // Assign the order
      await orderCreationService.assignOrderToRider(orderId, riderId);
      
      // Start pickup monitoring
      await pickupMonitoringService.startPickupTimer(orderId);
      
      console.log(`Order ${orderId} assigned to rider ${riderId} with pickup monitoring started`);
      
    } catch (error) {
      console.error('Error assigning order with monitoring:', error);
      throw error;
    }
  }
  
  /**
   * Simulates rider pickup confirmation - stops monitoring
   */
  async confirmPickup(orderId: number): Promise<void> {
    try {
      // Update order status to collected
      await orderCreationService.updateOrderStatus(orderId, 'collected', 0); // 0 as placeholder user ID
      
      // Stop pickup monitoring
      await pickupMonitoringService.stopPickupTimer(orderId);
      
      console.log(`Pickup confirmed for order ${orderId} - monitoring stopped`);
      
    } catch (error) {
      console.error('Error confirming pickup:', error);
      throw error;
    }
  }
  
  /**
   * Gets overdue pickup alerts for a store
   */
  async getStorePickupAlerts(storeId: number) {
    try {
      const alerts = await pickupMonitoringService.getOverduePickups(storeId);
      
      if (alerts.length > 0) {
        console.log(`Found ${alerts.length} overdue pickup alerts for store ${storeId}:`);
        alerts.forEach(alert => {
          console.log(`- Order ${alert.orderNumber}: ${alert.timeOverdue} minutes overdue (Rider: ${alert.riderName})`);
        });
      } else {
        console.log(`No overdue pickup alerts for store ${storeId}`);
      }
      
      return alerts;
      
    } catch (error) {
      console.error('Error getting pickup alerts:', error);
      throw error;
    }
  }
  
  /**
   * Updates pickup timeout for a store (OTL users only)
   */
  async updateStorePickupTimeout(storeId: number, timeoutMinutes: number, userId: number): Promise<void> {
    try {
      await pickupMonitoringService.updatePickupTimeout(storeId, timeoutMinutes, userId);
      console.log(`Pickup timeout updated to ${timeoutMinutes} minutes for store ${storeId}`);
      
    } catch (error) {
      console.error('Error updating pickup timeout:', error);
      throw error;
    }
  }
}

// Export singleton instance
export const orderCreationWithMonitoring = new OrderCreationWithMonitoring();

// Example usage:
/*
import { orderCreationWithMonitoring } from './pickup-monitoring-integration';

// Create order with automatic monitoring
const orderData = {
  title: 'Urgent Delivery',
  description: 'Important package for customer',
  pickupLocation: 'Store A - 123 Main St',
  deliveryLocation: '456 Oak Ave',
  customerName: 'John Doe',
  customerPhone: '1234567890',
  parcelCount: 2,
  qrCodeVisible: true,
  alerts: ['fragile', '18+'],
  assignmentType: 'manual' as const,
  selectedRiderId: 5
};

await orderCreationWithMonitoring.createOrderWithMonitoring(orderData, 1);

// Check for overdue pickups
const alerts = await orderCreationWithMonitoring.getStorePickupAlerts(1);

// Update timeout settings (OTL user)
await orderCreationWithMonitoring.updateStorePickupTimeout(1, 30, 2);
*/