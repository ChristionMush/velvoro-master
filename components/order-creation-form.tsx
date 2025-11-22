"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import { Loader2, Package, MapPin, User, Users, Phone, AlertTriangle, X } from "lucide-react"
import { OrderFormData, RiderRecommendation, ValidationError } from "@/lib/types/order"
import { validateOrderFormData, validateField, sanitizeOrderFormData, getValidAlerts } from "@/lib/validation/order-validation"
import { ErrorBoundary } from "@/components/ui/error-boundary"
import { useSuccessNotification, useErrorNotification } from "@/components/ui/notification"
import { InlineLoading, LoadingWithRetry } from "@/components/ui/loading-state"
import { FormField, FieldFeedback, FormErrorSummary, CharacterCount } from "@/components/ui/form-feedback"
import { useFormValidation, createValidationError } from "@/lib/hooks/use-error-handling"

interface OrderCreationFormProps {
  onOrderCreated: (order: any) => void
  onCancel: () => void
  className?: string
}

export default function OrderCreationForm({ onOrderCreated, onCancel, className }: OrderCreationFormProps) {
  // Notifications
  const showSuccess = useSuccessNotification()
  const showError = useErrorNotification()

  // Form validation
  const formValidation = useFormValidation<OrderFormData>((data) => {
    const validation = validateOrderFormData(data)
    return validation.errors.map(error => 
      createValidationError(error.field, error.message, error.code)
    )
  })

  // Form state
  const [formData, setFormData] = useState<Partial<OrderFormData>>({
    title: "",
    description: "",
    pickupLocation: "",
    deliveryLocation: "",
    customerName: "",
    customerPhone: "",
    parcelCount: 1,
    qrCodeVisible: true,
    customerDeliveryCode: "",
    alerts: [],
    assignmentType: "automatic",
    selectedRiderId: undefined,
    specialNotes: ""
  })

  // UI state
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isLoadingRiders, setIsLoadingRiders] = useState(false)
  const [ridersError, setRidersError] = useState<string | null>(null)
  const [recommendations, setRecommendations] = useState<RiderRecommendation[]>([])
  const [showRecommendations, setShowRecommendations] = useState(false)

  // Available alerts
  const availableAlerts = getValidAlerts() || []

  // Handle input changes with validation
  const handleInputChange = (field: keyof OrderFormData, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }))
    
    // Real-time field validation
    formValidation.validateField(field, value)
  }

  // Handle alert toggle
  const handleAlertToggle = (alert: string, checked: boolean) => {
    const currentAlerts = formData.alerts || []
    const newAlerts = checked 
      ? [...currentAlerts, alert]
      : currentAlerts.filter(a => a !== alert)
    
    handleInputChange('alerts', newAlerts)
  }

  // Load rider recommendations when assignment type is manual and pickup location is provided
  useEffect(() => {
    if (formData.assignmentType === 'manual' && formData.pickupLocation && formData.pickupLocation.trim().length > 5) {
      loadRiderRecommendations()
    } else {
      setRecommendations([])
      setShowRecommendations(false)
    }
  }, [formData.assignmentType, formData.pickupLocation])

  const loadRiderRecommendations = async () => {
    if (!formData.pickupLocation) return

    setIsLoadingRiders(true)
    setRidersError(null)
    
    try {
      const response = await fetch('/api/riders/recommendations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pickupLocation: formData.pickupLocation })
      })

      if (response.ok) {
        const data = await response.json()
        setRecommendations(data.data?.recommendations || [])
        setShowRecommendations(true)
      } else {
        const errorData = await response.json().catch(() => ({}))
        const errorMessage = errorData.error || `Failed to load recommendations (${response.status})`
        setRidersError(errorMessage)
        setRecommendations([])
        setShowRecommendations(false)
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Network error loading recommendations'
      setRidersError(errorMessage)
      setRecommendations([])
      setShowRecommendations(false)
    } finally {
      setIsLoadingRiders(false)
    }
  }

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    // Sanitize and validate form data
    const sanitizedData = sanitizeOrderFormData(formData)
    const isValid = await formValidation.validate(sanitizedData)
    
    if (!isValid) {
      showError(
        'Form Validation Failed',
        'Please fix the errors below and try again.'
      )
      return
    }

    setIsSubmitting(true)
    formValidation.clearErrors()

    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(sanitizedData)
      })

      const result = await response.json()

      if (response.ok && result.success) {
        showSuccess(
          'Order Created Successfully',
          `Order #${result.data.orderNumber} has been created and ${sanitizedData.assignmentType === 'automatic' ? 'queued for assignment' : 'assigned to rider'}.`
        )
        onOrderCreated(result.data)
      } else {
        // Handle server validation errors
        if (result.errors && Array.isArray(result.errors)) {
          result.errors.forEach((error: any) => {
            formValidation.addError(createValidationError(
              error.field || 'general',
              error.message,
              error.code || 'SERVER_ERROR'
            ))
          })
        } else {
          showError(
            'Failed to Create Order',
            result.error || 'An unexpected error occurred while creating the order.'
          )
        }
      }
    } catch (error) {
      console.error('Error creating order:', error)
      showError(
        'Network Error',
        'Unable to connect to the server. Please check your connection and try again.',
        {
          action: {
            label: 'Retry',
            onClick: () => handleSubmit(e)
          }
        }
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  // Retry loading riders
  const retryLoadRiders = () => {
    loadRiderRecommendations()
  }

  return (
    <ErrorBoundary>
      <Card className={`velvoro-card-elevated ${className}`}>
        <CardHeader className="pb-6">
          <CardTitle className="flex items-center gap-3 text-xl">
            <div className="p-2 rounded-lg bg-primary/20 border border-primary/30">
              <Package className="h-5 w-5 text-primary" />
            </div>
            Create New Order
          </CardTitle>
          <CardDescription className="text-muted-foreground">
            Fill in the order details and choose assignment method. All required fields must be completed.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Form error summary */}
            <FormErrorSummary 
              errors={formValidation.getGeneralErrors().map(error => ({
                field: error.field || 'general',
                message: error.message
              }))}
              onDismiss={formValidation.clearErrors}
            />

          {/* Order Details Section */}
          <div className="space-y-6">
            <div className="flex items-center gap-3 pb-2 border-b border-border">
              <div className="p-1.5 rounded-md bg-primary/20">
                <Package className="h-4 w-4 text-primary" />
              </div>
              <h3 className="text-lg font-semibold text-foreground">Order Details</h3>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                label="Order Title"
                required
                error={formValidation.getFieldError('title')}
                helpText="Brief description of the order"
              >
                <Input
                  id="title"
                  value={formData.title || ""}
                  onChange={(e) => handleInputChange('title', e.target.value)}
                  placeholder="e.g., Electronics delivery"
                  className={formValidation.hasFieldError('title') ? 'border-red-500' : ''}
                />
              </FormField>

              <FormField
                label="Parcel Count"
                required
                error={formValidation.getFieldError('parcelCount')}
                helpText="Number of packages (1-50)"
              >
                <Input
                  id="parcelCount"
                  type="number"
                  min="1"
                  max="50"
                  value={formData.parcelCount || 1}
                  onChange={(e) => handleInputChange('parcelCount', parseInt(e.target.value) || 1)}
                  className={formValidation.hasFieldError('parcelCount') ? 'border-red-500' : ''}
                />
              </FormField>
            </div>

            <FormField
              label="Order Description"
              required
              error={formValidation.getFieldError('description')}
              helpText="Detailed description of items to be delivered"
            >
              <textarea
                id="description"
                value={formData.description || ""}
                onChange={(e) => handleInputChange('description', e.target.value)}
                placeholder="Describe the items to be delivered..."
                rows={3}
                maxLength={500}
                className={`flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 ${
                  formValidation.hasFieldError('description') ? 'border-red-500' : ''
                }`}
              />
              <CharacterCount 
                current={(formData.description || "").length} 
                max={500}
                showOnlyWhenNearLimit
              />
            </FormField>
          </div>

          {/* Location Details Section */}
          <div className="space-y-6">
            <div className="flex items-center gap-3 pb-2 border-b border-border">
              <div className="p-1.5 rounded-md bg-blue-500/20">
                <MapPin className="h-4 w-4 text-blue-400" />
              </div>
              <h3 className="text-lg font-semibold text-foreground">Location Details</h3>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                label="Pickup Location"
                required
                error={formValidation.getFieldError('pickupLocation')}
                helpText="Full address where items will be collected"
              >
                <Input
                  id="pickupLocation"
                  value={formData.pickupLocation || ""}
                  onChange={(e) => handleInputChange('pickupLocation', e.target.value)}
                  placeholder="e.g., 123 Main St, Downtown"
                  className={formValidation.hasFieldError('pickupLocation') ? 'border-red-500' : ''}
                />
              </FormField>

              <FormField
                label="Delivery Location"
                required
                error={formValidation.getFieldError('deliveryLocation')}
                helpText="Full address where items will be delivered"
              >
                <Input
                  id="deliveryLocation"
                  value={formData.deliveryLocation || ""}
                  onChange={(e) => handleInputChange('deliveryLocation', e.target.value)}
                  placeholder="e.g., 456 Oak Ave, Midtown"
                  className={formValidation.hasFieldError('deliveryLocation') ? 'border-red-500' : ''}
                />
              </FormField>
            </div>
          </div>

          {/* Customer Details Section */}
          <div className="space-y-6">
            <div className="flex items-center gap-3 pb-2 border-b border-border">
              <div className="p-1.5 rounded-md bg-green-500/20">
                <User className="h-4 w-4 text-green-400" />
              </div>
              <h3 className="text-lg font-semibold text-foreground">Customer Details</h3>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                label="Customer Name"
                required
                error={formValidation.getFieldError('customerName')}
                helpText="Full name of the customer"
              >
                <Input
                  id="customerName"
                  value={formData.customerName || ""}
                  onChange={(e) => handleInputChange('customerName', e.target.value)}
                  placeholder="e.g., John Smith"
                  className={formValidation.hasFieldError('customerName') ? 'border-red-500' : ''}
                />
              </FormField>

              <FormField
                label="Customer Phone"
                required
                error={formValidation.getFieldError('customerPhone')}
                helpText="Contact number for delivery coordination"
              >
                <Input
                  id="customerPhone"
                  type="tel"
                  value={formData.customerPhone || ""}
                  onChange={(e) => handleInputChange('customerPhone', e.target.value)}
                  placeholder="e.g., +1234567890"
                  className={formValidation.hasFieldError('customerPhone') ? 'border-red-500' : ''}
                />
              </FormField>
            </div>

            <FormField
              label="Customer Delivery Code (Optional)"
              error={formValidation.getFieldError('customerDeliveryCode')}
              helpText="4-10 alphanumeric characters for secure delivery"
            >
              <Input
                id="customerDeliveryCode"
                value={formData.customerDeliveryCode || ""}
                onChange={(e) => handleInputChange('customerDeliveryCode', e.target.value)}
                placeholder="e.g., ABC123"
                maxLength={10}
                className={formValidation.hasFieldError('customerDeliveryCode') ? 'border-red-500' : ''}
              />
            </FormField>
          </div>

          {/* Delivery Options Section */}
          <div className="space-y-6">
            <div className="flex items-center gap-3 pb-2 border-b border-border">
              <div className="p-1.5 rounded-md bg-yellow-500/20">
                <Package className="h-4 w-4 text-yellow-400" />
              </div>
              <h3 className="text-lg font-semibold text-foreground">Delivery Options</h3>
            </div>
            
            <div className="flex items-center space-x-2">
              <Checkbox
                id="qrCodeVisible"
                checked={formData.qrCodeVisible || false}
                onCheckedChange={(checked) => handleInputChange('qrCodeVisible', checked)}
              />
              <Label htmlFor="qrCodeVisible">QR Code Visible to Customer</Label>
            </div>

            <div className="space-y-3">
              <Label>Delivery Alerts</Label>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {availableAlerts.map((alert) => (
                  <div key={alert} className="flex items-center space-x-2">
                    <Checkbox
                      id={`alert-${alert}`}
                      checked={(formData.alerts || []).includes(alert)}
                      onCheckedChange={(checked) => handleAlertToggle(alert, checked as boolean)}
                    />
                    <Label htmlFor={`alert-${alert}`} className="text-sm">
                      {alert.replace('_', ' ')}
                    </Label>
                  </div>
                ))}
              </div>
              {(formData.alerts || []).length > 0 && (
                <div className="flex flex-wrap gap-1 mt-2">
                  {(formData.alerts || []).map((alert) => (
                    <Badge key={alert} variant="secondary" className="text-xs">
                      {alert.replace('_', ' ')}
                      <button
                        type="button"
                        onClick={() => handleAlertToggle(alert, false)}
                        className="ml-1 hover:text-red-600"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            <FormField
              label="Special Notes (Optional)"
              error={formValidation.getFieldError('specialNotes')}
              helpText="Any special instructions or notes for the delivery"
            >
              <textarea
                id="specialNotes"
                value={formData.specialNotes || ""}
                onChange={(e) => handleInputChange('specialNotes', e.target.value)}
                placeholder="Any special instructions or notes..."
                rows={2}
                maxLength={500}
                className={`flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 ${
                  formValidation.hasFieldError('specialNotes') ? 'border-red-500' : ''
                }`}
              />
              <CharacterCount 
                current={(formData.specialNotes || "").length} 
                max={500}
                showOnlyWhenNearLimit
              />
            </FormField>
          </div>

          {/* Assignment Section */}
          <div className="space-y-6">
            <div className="flex items-center gap-3 pb-2 border-b border-border">
              <div className="p-1.5 rounded-md bg-purple-500/20">
                <Users className="h-4 w-4 text-purple-400" />
              </div>
              <h3 className="text-lg font-semibold text-foreground">Assignment Method</h3>
            </div>
            
            <FormField
              label="Assignment Type"
              required
              error={formValidation.getFieldError('assignmentType')}
              helpText="Choose how to assign this order to riders"
            >
              <Select
                value={formData.assignmentType || "automatic"}
                onValueChange={(value) => handleInputChange('assignmentType', value as 'manual' | 'automatic')}
              >
                <SelectTrigger id="assignmentType" className={formValidation.hasFieldError('assignmentType') ? 'border-red-500' : ''}>
                  <SelectValue placeholder="Select assignment method" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="automatic">Queue for System Assignment</SelectItem>
                  <SelectItem value="manual">Assign to Specific Rider</SelectItem>
                </SelectContent>
              </Select>
            </FormField>

            {/* Rider Recommendations for Manual Assignment */}
            {formData.assignmentType === 'manual' && (
              <div className="space-y-3">
                <LoadingWithRetry
                  isLoading={isLoadingRiders}
                  error={ridersError}
                  onRetry={retryLoadRiders}
                  title="Loading rider recommendations..."
                  message="Finding the best available riders for this pickup location"
                />

                {showRecommendations && recommendations.length > 0 && (
                  <FormField
                    label="Recommended Riders"
                    error={formValidation.getFieldError('selectedRiderId')}
                    helpText="Select the best rider based on proximity and performance"
                  >
                    <div className="grid gap-2 max-h-60 overflow-y-auto">
                      {recommendations.map((rider) => (
                        <div
                          key={rider.riderId}
                          className={`p-3 border rounded-lg cursor-pointer transition-colors ${
                            formData.selectedRiderId === rider.riderId
                              ? 'border-blue-500 bg-blue-50'
                              : 'hover:bg-gray-50'
                          }`}
                          onClick={() => handleInputChange('selectedRiderId', rider.riderId)}
                        >
                          <div className="flex justify-between items-start">
                            <div>
                              <h4 className="font-medium">{rider.riderName}</h4>
                              <p className="text-sm text-gray-600">{rider.currentLocation}</p>
                            </div>
                            <div className="text-right">
                              <p className="text-sm font-medium">ETA: {rider.estimatedArrival}</p>
                              <div className="flex gap-1 mt-1">
                                <Badge variant="outline" className="text-xs">
                                  OTD: {rider.otdScore}%
                                </Badge>
                                <Badge variant="outline" className="text-xs">
                                  Score: {rider.performanceScore}
                                </Badge>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </FormField>
                )}

                {showRecommendations && recommendations.length === 0 && !isLoadingRiders && !ridersError && (
                  <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-md">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4 text-yellow-600" />
                      <p className="text-sm text-yellow-800">
                        No riders available for this pickup location. Please try automatic assignment.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Form Actions */}
          <div className="flex gap-4 pt-6 border-t border-border">
            <Button
              type="submit"
              disabled={isSubmitting || formValidation.isValidating}
              className="velvoro-button-primary flex-1 h-12"
            >
              <InlineLoading 
                isLoading={isSubmitting}
                loadingText="Creating Order..."
                size="sm"
              >
                <Package className="h-4 w-4 mr-2" />
                Create Order
              </InlineLoading>
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
              disabled={isSubmitting}
              className="px-8 h-12 border-border hover:bg-accent"
            >
              Cancel
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
    </ErrorBoundary>
  )
}