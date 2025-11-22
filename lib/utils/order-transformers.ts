// Data transformation utilities for order processing

import { Order, OrderFormData, User, RiderRecommendation } from '../types/order';

/**
 * Transforms OrderFormData to database Order format
 */
export function transformFormDataToOrder(
  formData: OrderFormData,
  creatorId: number,
  storeId: number,
  orderNumber: string
): Partial<Order> {
  return {
    orderNumber,
    storeId,
    customerName: formData.customerName,
    customerPhone: formData.customerPhone,
    customerAddress: formData.deliveryLocation,
    specialNotes: formData.specialNotes || null,
    parcelCount: formData.parcelCount,
    alerts: formData.alerts.length > 0 ? formData.alerts : null,
    status: 'pending',
    assignedRiderId: formData.assignmentType === 'manual' ? formData.selectedRiderId : null,
    createdAt: new Date(),
    assignedAt: formData.assignmentType === 'manual' ? new Date() : null,
    enterCode: formData.customerDeliveryCode || null,
    
    // New fields for controller order creation
    title: formData.title,
    description: formData.description,
    pickupLocation: formData.pickupLocation,
    qrCodeVisible: formData.qrCodeVisible,
    customerDeliveryCode: formData.customerDeliveryCode || null,
    createdBy: creatorId
  };
}

/**
 * Transforms database row to Order interface
 */
export function transformDatabaseRowToOrder(row: any): Order {
  return {
    id: row.id,
    orderNumber: row.order_number,
    storeId: row.store_id,
    customerName: row.customer_name,
    customerPhone: row.customer_phone,
    customerAddress: row.customer_address,
    specialNotes: row.special_notes,
    parcelCount: row.parcel_count,
    qrCodes: row.qr_codes ? JSON.parse(row.qr_codes) : null,
    alerts: row.alerts ? JSON.parse(row.alerts) : null,
    status: row.status,
    assignedRiderId: row.assigned_rider_id,
    secondaryRiderId: row.secondary_rider_id,
    createdAt: new Date(row.created_at),
    assignedAt: row.assigned_at ? new Date(row.assigned_at) : null,
    collectedAt: row.collected_at ? new Date(row.collected_at) : null,
    deliveredAt: row.delivered_at ? new Date(row.delivered_at) : null,
    returnedAt: row.returned_at ? new Date(row.returned_at) : null,
    estimatedDeliveryTime: row.estimated_delivery_time ? new Date(row.estimated_delivery_time) : null,
    enterCode: row.enter_code,
    
    // New fields
    title: row.title,
    description: row.description,
    pickupLocation: row.pickup_location,
    qrCodeVisible: row.qr_code_visible,
    customerDeliveryCode: row.customer_delivery_code,
    createdBy: row.created_by
  };
}

/**
 * Transforms database row to User interface
 */
export function transformDatabaseRowToUser(row: any): User {
  return {
    id: row.id,
    username: row.username,
    email: row.email,
    role: row.role,
    fullName: row.full_name,
    phone: row.phone,
    status: row.status,
    storeId: row.store_id,
    createdAt: new Date(row.created_at),
    lastLogin: row.last_login ? new Date(row.last_login) : null
  };
}

/**
 * Transforms rider data to RiderRecommendation format
 */
export function transformRiderToRecommendation(
  rider: User,
  proximityScore: number,
  otdScore: number,
  performanceScore: number,
  estimatedArrival: string,
  currentLocation: string,
  isAvailable: boolean = true
): RiderRecommendation {
  return {
    riderId: rider.id,
    riderName: rider.fullName,
    proximityScore,
    otdScore,
    performanceScore,
    estimatedArrival,
    currentLocation,
    isAvailable
  };
}

/**
 * Generates a unique order number
 */
export function generateOrderNumber(storeId: number): string {
  const timestamp = Date.now().toString(36).toUpperCase();
  const storePrefix = storeId.toString().padStart(3, '0');
  const random = Math.random().toString(36).substring(2, 5).toUpperCase();
  
  return `ORD-${storePrefix}-${timestamp}-${random}`;
}

/**
 * Calculates estimated delivery time based on distance and current load
 */
export function calculateEstimatedDeliveryTime(
  pickupLocation: string,
  deliveryLocation: string,
  currentLoad: number = 0
): Date {
  // Base delivery time: 30 minutes
  let estimatedMinutes = 30;
  
  // Add time based on current rider load (5 minutes per existing order)
  estimatedMinutes += currentLoad * 5;
  
  // Add buffer time for pickup (10 minutes)
  estimatedMinutes += 10;
  
  // TODO: In a real implementation, this would use actual distance calculation
  // For now, we'll use a simple heuristic based on address length as a proxy
  const distanceHeuristic = Math.max(pickupLocation.length, deliveryLocation.length);
  if (distanceHeuristic > 100) {
    estimatedMinutes += 15; // Longer addresses might indicate longer distances
  }
  
  const estimatedTime = new Date();
  estimatedTime.setMinutes(estimatedTime.getMinutes() + estimatedMinutes);
  
  return estimatedTime;
}

/**
 * Formats phone number for display
 */
export function formatPhoneNumber(phone: string): string {
  // Remove all non-digit characters
  const cleaned = phone.replace(/\D/g, '');
  
  // Format based on length
  if (cleaned.length === 10) {
    return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3, 6)}-${cleaned.slice(6)}`;
  } else if (cleaned.length === 11 && cleaned.startsWith('1')) {
    return `+1 (${cleaned.slice(1, 4)}) ${cleaned.slice(4, 7)}-${cleaned.slice(7)}`;
  }
  
  // Return original if we can't format it
  return phone;
}

/**
 * Formats address for display (capitalizes first letter of each word)
 */
export function formatAddress(address: string): string {
  return address
    .toLowerCase()
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

/**
 * Calculates order priority score based on various factors
 */
export function calculateOrderPriority(
  alerts: string[],
  parcelCount: number,
  customerDeliveryCode?: string
): number {
  let priority = 1; // Base priority
  
  // Increase priority for urgent alerts
  if (alerts.includes('urgent')) priority += 3;
  if (alerts.includes('fragile')) priority += 2;
  if (alerts.includes('perishable')) priority += 2;
  if (alerts.includes('18+')) priority += 1;
  
  // Increase priority for multiple parcels
  if (parcelCount > 3) priority += 1;
  if (parcelCount > 5) priority += 2;
  
  // Increase priority if customer provided delivery code
  if (customerDeliveryCode) priority += 1;
  
  return Math.min(priority, 10); // Cap at 10
}

/**
 * Validates and normalizes alert types
 */
export function normalizeAlerts(alerts: string[]): string[] {
  const validAlerts = [
    '18+',
    'fragile',
    'urgent',
    'heavy',
    'liquid',
    'perishable',
    'signature_required',
    'photo_required'
  ];
  
  return alerts
    .map(alert => alert.toLowerCase().trim())
    .filter(alert => validAlerts.includes(alert))
    .filter((alert, index, arr) => arr.indexOf(alert) === index); // Remove duplicates
}

/**
 * Converts order status to human-readable format
 */
export function formatOrderStatus(status: string): string {
  const statusMap: Record<string, string> = {
    'pending': 'Pending Assignment',
    'assigned': 'Assigned to Rider',
    'collected': 'Collected by Rider',
    'in_transit': 'In Transit',
    'delivered': 'Delivered',
    'returned': 'Returned to Store',
    'cancelled': 'Cancelled'
  };
  
  return statusMap[status] || status;
}

/**
 * Determines if an order can be modified based on its status
 */
export function canModifyOrder(status: string): boolean {
  return ['pending', 'assigned'].includes(status);
}

/**
 * Determines if an order can be cancelled based on its status
 */
export function canCancelOrder(status: string): boolean {
  return ['pending', 'assigned', 'collected'].includes(status);
}