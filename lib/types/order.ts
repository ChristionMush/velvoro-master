// Order-related TypeScript interfaces and types

export type OrderStatus = 
  | 'pending' 
  | 'assigned' 
  | 'collected' 
  | 'in_transit' 
  | 'delivered' 
  | 'returned' 
  | 'cancelled';

export type UserRole = 
  | 'rider' 
  | 'controller' 
  | 'otl' 
  | 'regional' 
  | 'admin';

export type AssignmentType = 'manual' | 'automatic';

// Core Order interface based on existing database schema with extensions
export interface Order {
  id: number;
  orderNumber: string;
  storeId: number;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  specialNotes?: string;
  parcelCount: number;
  qrCodes?: string[];
  alerts?: string[];
  status: OrderStatus;
  assignedRiderId?: number;
  secondaryRiderId?: number;
  createdAt: Date;
  assignedAt?: Date;
  collectedAt?: Date;
  deliveredAt?: Date;
  returnedAt?: Date;
  estimatedDeliveryTime?: Date;
  enterCode?: string;
  
  // New fields for controller order creation
  title?: string;
  description?: string;
  pickupLocation?: string;
  qrCodeVisible?: boolean;
  customerDeliveryCode?: string;
  createdBy?: number;
}

// Form data interface for order creation
export interface OrderFormData {
  title: string;
  description: string;
  pickupLocation: string;
  deliveryLocation: string;
  customerName: string;
  customerPhone: string;
  parcelCount: number;
  qrCodeVisible: boolean;
  customerDeliveryCode?: string;
  alerts: string[];
  assignmentType: AssignmentType;
  selectedRiderId?: number;
  specialNotes?: string;
}

// Rider recommendation interface
export interface RiderRecommendation {
  riderId: number;
  riderName: string;
  proximityScore: number;
  otdScore: number;
  performanceScore: number;
  estimatedArrival: string;
  currentLocation: string;
  isAvailable: boolean;
}

// Pickup monitoring interfaces
export interface PickupAlert {
  orderId: string;
  orderNumber: string;
  riderName: string;
  timeOverdue: number;
  orderTitle: string;
  pickupLocation: string;
  assignedAt: Date;
}

export interface PickupMonitor {
  id: number;
  orderId: number;
  timeoutMinutes: number;
  startTime: Date;
  alertSent: boolean;
  status: 'active' | 'completed' | 'cancelled';
  createdAt: Date;
  updatedAt: Date;
}

// Store settings interface
export interface StoreSetting {
  id: number;
  storeId: number;
  settingKey: string;
  settingValue: string;
  updatedBy: number;
  updatedAt: Date;
}

// Notification interface for pickup alerts
export interface PickupNotification {
  id: string;
  orderId: number;
  orderNumber: string;
  riderName: string;
  riderPhone?: string;
  timeOverdue: number;
  orderTitle: string;
  pickupLocation: string;
  assignedAt: Date;
  notificationSentAt: Date;
  severity: 'warning' | 'critical';
}

// User interface for authentication context
export interface User {
  id: number;
  username: string;
  email: string;
  role: UserRole;
  fullName: string;
  phone?: string;
  status: 'active' | 'inactive' | 'suspended';
  storeId?: number;
  createdAt: Date;
  lastLogin?: Date;
}

// Store interface
export interface Store {
  id: number;
  name: string;
  address: string;
  phone?: string;
  operatingHours?: Record<string, any>;
  riderCapacity: number;
  status: string;
  otlId?: number;
  regionalManagerId?: number;
  createdAt: Date;
}

// Validation error interface
export interface ValidationError {
  field: string;
  message: string;
  code: string;
}

// API response interfaces
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  errors?: ValidationError[];
  message?: string;
}

export interface OrderCreationResponse extends ApiResponse {
  data?: {
    order: Order;
    orderNumber: string;
  };
}

export interface RiderRecommendationResponse extends ApiResponse {
  data?: {
    recommendations: RiderRecommendation[];
    totalCount: number;
  };
}