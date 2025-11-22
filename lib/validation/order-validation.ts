// Order validation schemas and utilities

import { OrderFormData, ValidationError, AssignmentType } from '../types/order';

// Validation result interface
export interface ValidationResult {
  isValid: boolean;
  errors: ValidationError[];
}

// Phone number validation regex (supports various formats)
const PHONE_REGEX = /^[\+]?[1-9][\d]{0,15}$/;

// Order title validation (2-200 characters, alphanumeric with spaces and basic punctuation)
const ORDER_TITLE_REGEX = /^[a-zA-Z0-9\s\-_.,!?()]{2,200}$/;

// Location validation (basic address format)
const LOCATION_REGEX = /^[a-zA-Z0-9\s\-_.,#()]{5,500}$/;

// Customer name validation (2-100 characters, letters and spaces)
const CUSTOMER_NAME_REGEX = /^[a-zA-Z\s]{2,100}$/;

// Delivery code validation (4-10 alphanumeric characters)
const DELIVERY_CODE_REGEX = /^[a-zA-Z0-9]{4,10}$/;

// Available alert types
const VALID_ALERTS = [
  '18+',
  'fragile',
  'urgent',
  'heavy',
  'liquid',
  'perishable',
  'signature_required',
  'photo_required'
];

/**
 * Validates order form data
 */
export function validateOrderFormData(data: Partial<OrderFormData>): ValidationResult {
  const errors: ValidationError[] = [];

  // Required field validations
  if (!data.title || data.title.trim().length === 0) {
    errors.push({
      field: 'title',
      message: 'Order title is required',
      code: 'REQUIRED_FIELD'
    });
  } else if (!ORDER_TITLE_REGEX.test(data.title.trim())) {
    errors.push({
      field: 'title',
      message: 'Order title must be 2-200 characters and contain only letters, numbers, spaces, and basic punctuation',
      code: 'INVALID_FORMAT'
    });
  }

  if (!data.description || data.description.trim().length === 0) {
    errors.push({
      field: 'description',
      message: 'Order description is required',
      code: 'REQUIRED_FIELD'
    });
  } else if (data.description.trim().length < 5 || data.description.trim().length > 1000) {
    errors.push({
      field: 'description',
      message: 'Order description must be between 5 and 1000 characters',
      code: 'INVALID_LENGTH'
    });
  }

  if (!data.pickupLocation || data.pickupLocation.trim().length === 0) {
    errors.push({
      field: 'pickupLocation',
      message: 'Pickup location is required',
      code: 'REQUIRED_FIELD'
    });
  } else if (!LOCATION_REGEX.test(data.pickupLocation.trim())) {
    errors.push({
      field: 'pickupLocation',
      message: 'Pickup location must be a valid address (5-500 characters)',
      code: 'INVALID_FORMAT'
    });
  }

  if (!data.deliveryLocation || data.deliveryLocation.trim().length === 0) {
    errors.push({
      field: 'deliveryLocation',
      message: 'Delivery location is required',
      code: 'REQUIRED_FIELD'
    });
  } else if (!LOCATION_REGEX.test(data.deliveryLocation.trim())) {
    errors.push({
      field: 'deliveryLocation',
      message: 'Delivery location must be a valid address (5-500 characters)',
      code: 'INVALID_FORMAT'
    });
  }

  if (!data.customerName || data.customerName.trim().length === 0) {
    errors.push({
      field: 'customerName',
      message: 'Customer name is required',
      code: 'REQUIRED_FIELD'
    });
  } else if (!CUSTOMER_NAME_REGEX.test(data.customerName.trim())) {
    errors.push({
      field: 'customerName',
      message: 'Customer name must be 2-100 characters and contain only letters and spaces',
      code: 'INVALID_FORMAT'
    });
  }

  if (!data.customerPhone || data.customerPhone.trim().length === 0) {
    errors.push({
      field: 'customerPhone',
      message: 'Customer phone is required',
      code: 'REQUIRED_FIELD'
    });
  } else if (!PHONE_REGEX.test(data.customerPhone.trim().replace(/[\s\-()]/g, ''))) {
    errors.push({
      field: 'customerPhone',
      message: 'Customer phone must be a valid phone number',
      code: 'INVALID_FORMAT'
    });
  }

  // Parcel count validation
  if (data.parcelCount === undefined || data.parcelCount === null) {
    errors.push({
      field: 'parcelCount',
      message: 'Parcel count is required',
      code: 'REQUIRED_FIELD'
    });
  } else if (!Number.isInteger(data.parcelCount) || data.parcelCount < 1 || data.parcelCount > 50) {
    errors.push({
      field: 'parcelCount',
      message: 'Parcel count must be a whole number between 1 and 50',
      code: 'INVALID_RANGE'
    });
  }

  // QR code visibility validation
  if (data.qrCodeVisible === undefined || data.qrCodeVisible === null) {
    errors.push({
      field: 'qrCodeVisible',
      message: 'QR code visibility setting is required',
      code: 'REQUIRED_FIELD'
    });
  } else if (typeof data.qrCodeVisible !== 'boolean') {
    errors.push({
      field: 'qrCodeVisible',
      message: 'QR code visibility must be true or false',
      code: 'INVALID_TYPE'
    });
  }

  // Optional customer delivery code validation
  if (data.customerDeliveryCode && data.customerDeliveryCode.trim().length > 0) {
    if (!DELIVERY_CODE_REGEX.test(data.customerDeliveryCode.trim())) {
      errors.push({
        field: 'customerDeliveryCode',
        message: 'Customer delivery code must be 4-10 alphanumeric characters',
        code: 'INVALID_FORMAT'
      });
    }
  }

  // Alerts validation
  if (data.alerts && Array.isArray(data.alerts)) {
    if (data.alerts.length > 10) {
      errors.push({
        field: 'alerts',
        message: 'Maximum of 10 alerts allowed',
        code: 'INVALID_RANGE'
      });
    }

    const invalidAlerts = data.alerts.filter(alert => !VALID_ALERTS.includes(alert));
    if (invalidAlerts.length > 0) {
      errors.push({
        field: 'alerts',
        message: `Invalid alert types: ${invalidAlerts.join(', ')}. Valid alerts: ${VALID_ALERTS.join(', ')}`,
        code: 'INVALID_VALUE'
      });
    }
  }

  // Assignment type validation
  if (!data.assignmentType) {
    errors.push({
      field: 'assignmentType',
      message: 'Assignment type is required',
      code: 'REQUIRED_FIELD'
    });
  } else if (!['manual', 'automatic'].includes(data.assignmentType)) {
    errors.push({
      field: 'assignmentType',
      message: 'Assignment type must be either "manual" or "automatic"',
      code: 'INVALID_VALUE'
    });
  }

  // Manual assignment validation
  if (data.assignmentType === 'manual') {
    if (!data.selectedRiderId) {
      errors.push({
        field: 'selectedRiderId',
        message: 'Rider selection is required for manual assignment',
        code: 'REQUIRED_FIELD'
      });
    } else if (!Number.isInteger(data.selectedRiderId) || data.selectedRiderId <= 0) {
      errors.push({
        field: 'selectedRiderId',
        message: 'Selected rider ID must be a positive integer',
        code: 'INVALID_TYPE'
      });
    }
  }

  // Optional special notes validation
  if (data.specialNotes && data.specialNotes.trim().length > 500) {
    errors.push({
      field: 'specialNotes',
      message: 'Special notes cannot exceed 500 characters',
      code: 'INVALID_LENGTH'
    });
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Validates individual fields for real-time validation
 */
export function validateField(fieldName: keyof OrderFormData, value: any): ValidationError | null {
  const partialData: Partial<OrderFormData> = { [fieldName]: value };
  const result = validateOrderFormData(partialData);
  
  return result.errors.find(error => error.field === fieldName) || null;
}

/**
 * Sanitizes order form data by trimming strings and normalizing values
 */
export function sanitizeOrderFormData(data: Partial<OrderFormData>): Partial<OrderFormData> {
  const sanitized: Partial<OrderFormData> = { ...data };

  // Trim string fields
  if (sanitized.title) sanitized.title = sanitized.title.trim();
  if (sanitized.description) sanitized.description = sanitized.description.trim();
  if (sanitized.pickupLocation) sanitized.pickupLocation = sanitized.pickupLocation.trim();
  if (sanitized.deliveryLocation) sanitized.deliveryLocation = sanitized.deliveryLocation.trim();
  if (sanitized.customerName) sanitized.customerName = sanitized.customerName.trim();
  if (sanitized.customerPhone) {
    // Normalize phone number by removing spaces, dashes, and parentheses
    sanitized.customerPhone = sanitized.customerPhone.trim().replace(/[\s\-()]/g, '');
  }
  if (sanitized.customerDeliveryCode) {
    sanitized.customerDeliveryCode = sanitized.customerDeliveryCode.trim().toUpperCase();
  }
  if (sanitized.specialNotes) sanitized.specialNotes = sanitized.specialNotes.trim();

  // Ensure alerts is an array
  if (!Array.isArray(sanitized.alerts)) {
    sanitized.alerts = [];
  }

  // Remove duplicate alerts
  if (sanitized.alerts) {
    sanitized.alerts = [...new Set(sanitized.alerts)];
  }

  return sanitized;
}

/**
 * Validates rider ID for assignment
 */
export function validateRiderId(riderId: number): ValidationError | null {
  if (!Number.isInteger(riderId) || riderId <= 0) {
    return {
      field: 'riderId',
      message: 'Rider ID must be a positive integer',
      code: 'INVALID_TYPE'
    };
  }
  return null;
}

/**
 * Validates assignment type
 */
export function validateAssignmentType(assignmentType: string): ValidationError | null {
  if (!['manual', 'automatic'].includes(assignmentType)) {
    return {
      field: 'assignmentType',
      message: 'Assignment type must be either "manual" or "automatic"',
      code: 'INVALID_VALUE'
    };
  }
  return null;
}

/**
 * Gets available alert types
 */
export function getValidAlerts(): string[] {
  return [...VALID_ALERTS];
}