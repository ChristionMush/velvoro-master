"use client"

import { useEffect, useState } from "react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Users, AlertTriangle, Package, MapPin, User, Phone } from "lucide-react"
import { WizardContextType } from "@/components/order-creation-wizard"
import { FormField } from "@/components/ui/form-feedback"
import { validateStep4 } from "@/lib/hooks/use-wizard-state"
import { RiderRecommendation } from "@/lib/types/order"
import { LoadingWithRetry } from "@/components/ui/loading-state"

interface Step4AssignmentProps {
  wizardContext: WizardContextType
}

export default function Step4Assignment({ wizardContext }: Step4AssignmentProps) {
  const { state, actions } = wizardContext

  // Rider recommendation state
  const [isLoadingRiders, setIsLoadingRiders] = useState(false)
  const [ridersError, setRidersError] = useState<string | null>(null)
  const [recommendations, setRecommendations] = useState<RiderRecommendation[]>([])
  const [showRecommendations, setShowRecommendations] = useState(false)

  // Handle input changes
  const handleInputChange = (field: keyof typeof state.formData, value: any) => {
    actions.updateFormData({ [field]: value })
    
    // Clear errors for this step when user makes changes
    if (state.stepErrors[4]?.length > 0) {
      actions.clearStepErrors(4)
    }
  }

  // Load rider recommendations when assignment type is manual
  useEffect(() => {
    if (state.formData.assignmentType === 'manual' && state.formData.pickupLocation && state.formData.pickupLocation.trim().length > 5) {
      loadRiderRecommendations()
    } else {
      setRecommendations([])
      setShowRecommendations(false)
      // Clear selected rider if switching to automatic
      if (state.formData.assignmentType === 'automatic' && state.formData.selectedRiderId) {
        handleInputChange('selectedRiderId', undefined)
      }
    }
  }, [state.formData.assignmentType, state.formData.pickupLocation])

  // Validate step whenever form data changes
  useEffect(() => {
    const validation = validateStep4(state.formData)
    actions.updateStepValidation(4, validation.isValid)
    
    // Update step errors
    actions.clearStepErrors(4)
    validation.errors.forEach(error => actions.addStepError(4, error))
  }, [state.formData, actions])

  const loadRiderRecommendations = async () => {
    if (!state.formData.pickupLocation) return

    setIsLoadingRiders(true)
    setRidersError(null)
    
    try {
      const response = await fetch('/api/riders/recommendations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pickupLocation: state.formData.pickupLocation })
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

  const retryLoadRiders = () => {
    loadRiderRecommendations()
  }

  return (
    <div className="space-y-6">
      {/* Section Header */}
      <div className="flex items-center gap-3 pb-4 border-b border-border">
        <div className="p-2 rounded-lg bg-purple-500/20 border border-purple-500/30">
          <Users className="h-5 w-5 text-purple-500" />
        </div>
        <div>
          <h3 className="text-lg font-semibold text-foreground">Assignment & Review</h3>
          <p className="text-sm text-muted-foreground">
            Choose assignment method and review order details before creation
          </p>
        </div>
      </div>

      {/* Assignment Method */}
      <div className="space-y-4">
        <FormField
          label="Assignment Type"
          required
          helpText="Choose how to assign this order to riders"
          error={state.stepErrors[4]?.find(error => error.includes('assignment'))}
        >
          <Select
            value={state.formData.assignmentType || "automatic"}
            onValueChange={(value) => handleInputChange('assignmentType', value as 'manual' | 'automatic')}
          >
            <SelectTrigger className="h-11">
              <SelectValue placeholder="Select assignment method" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="automatic">Queue for System Assignment</SelectItem>
              <SelectItem value="manual">Assign to Specific Rider</SelectItem>
            </SelectContent>
          </Select>
        </FormField>

        {/* Rider Recommendations for Manual Assignment */}
        {state.formData.assignmentType === 'manual' && (
          <div className="space-y-4">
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
                error={state.stepErrors[4]?.find(error => error.includes('rider'))}
                helpText="Select the best rider based on proximity and performance"
              >
                <div className="grid gap-3 max-h-60 overflow-y-auto">
                  {recommendations.map((rider) => (
                    <div
                      key={rider.riderId}
                      className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                        state.formData.selectedRiderId === rider.riderId
                          ? 'border-purple-500 bg-purple-50'
                          : 'hover:bg-gray-50 border-border'
                      }`}
                      onClick={() => handleInputChange('selectedRiderId', rider.riderId)}
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="font-medium text-foreground">{rider.riderName}</h4>
                          <p className="text-sm text-muted-foreground">{rider.currentLocation}</p>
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
              <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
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

      {/* Order Review Summary */}
      <div className="space-y-4">
        <h4 className="text-sm font-medium text-foreground">Order Summary</h4>
        <div className="bg-muted/50 rounded-lg p-4 space-y-4">
          {/* Order Details */}
          <div className="flex items-start gap-3">
            <Package className="h-4 w-4 text-muted-foreground mt-0.5" />
            <div className="flex-1">
              <p className="text-sm font-medium">{state.formData.title || 'Untitled Order'}</p>
              <p className="text-xs text-muted-foreground">{state.formData.description || 'No description'}</p>
              <p className="text-xs text-muted-foreground mt-1">
                {state.formData.parcelCount || 1} parcel{(state.formData.parcelCount || 1) > 1 ? 's' : ''}
              </p>
            </div>
          </div>

          {/* Locations */}
          <div className="flex items-start gap-3">
            <MapPin className="h-4 w-4 text-muted-foreground mt-0.5" />
            <div className="flex-1">
              <p className="text-sm font-medium">Pickup: {state.formData.pickupLocation || 'Not specified'}</p>
              <p className="text-sm font-medium">Delivery: {state.formData.deliveryLocation || 'Not specified'}</p>
            </div>
          </div>

          {/* Customer */}
          <div className="flex items-start gap-3">
            <User className="h-4 w-4 text-muted-foreground mt-0.5" />
            <div className="flex-1">
              <p className="text-sm font-medium">{state.formData.customerName || 'No customer name'}</p>
              <div className="flex items-center gap-2 mt-1">
                <Phone className="h-3 w-3 text-muted-foreground" />
                <p className="text-xs text-muted-foreground">{state.formData.customerPhone || 'No phone number'}</p>
              </div>
              {state.formData.customerDeliveryCode && (
                <p className="text-xs text-muted-foreground mt-1">
                  Delivery Code: {state.formData.customerDeliveryCode}
                </p>
              )}
            </div>
          </div>

          {/* Assignment */}
          <div className="flex items-start gap-3">
            <Users className="h-4 w-4 text-muted-foreground mt-0.5" />
            <div className="flex-1">
              <p className="text-sm font-medium">
                Assignment: {state.formData.assignmentType === 'automatic' ? 'System Assignment' : 'Manual Assignment'}
              </p>
              {state.formData.assignmentType === 'manual' && state.formData.selectedRiderId && (
                <p className="text-xs text-muted-foreground mt-1">
                  Rider: {recommendations.find(r => r.riderId === state.formData.selectedRiderId)?.riderName || 'Selected'}
                </p>
              )}
            </div>
          </div>

          {/* Alerts */}
          {(state.formData.alerts || []).length > 0 && (
            <div className="flex flex-wrap gap-1">
              {(state.formData.alerts || []).map((alert) => (
                <Badge key={alert} variant="secondary" className="text-xs">
                  {alert.replace('_', ' ')}
                </Badge>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Validation Summary */}
      {state.stepErrors[4]?.length > 0 && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
          <h4 className="text-sm font-medium text-red-800 mb-2">Please fix the following issues:</h4>
          <ul className="text-sm text-red-700 space-y-1">
            {state.stepErrors[4].map((error, index) => (
              <li key={index} className="flex items-start gap-2">
                <span className="text-red-500 mt-0.5">•</span>
                {error}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Progress Indicator */}
      <div className="bg-muted/50 rounded-lg p-4">
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Step 4 Progress</span>
          <span className={`font-medium ${validateStep4(state.formData).isValid ? 'text-green-600' : 'text-muted-foreground'}`}>
            {validateStep4(state.formData).isValid ? 'Ready to Submit' : 'In Progress'}
          </span>
        </div>
        <div className="mt-2 w-full bg-muted rounded-full h-2">
          <div 
            className={`h-2 rounded-full transition-all duration-300 ${
              validateStep4(state.formData).isValid ? 'bg-green-500 w-full' : 'bg-purple-500 w-4/5'
            }`}
          />
        </div>
      </div>
    </div>
  )
}