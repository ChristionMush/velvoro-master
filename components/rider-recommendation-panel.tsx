"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { MapPin, Clock, Star, TrendingUp, User, CheckCircle } from "lucide-react"
import { RiderRecommendation } from "@/lib/types/order"
import { ErrorBoundary } from "@/components/ui/error-boundary"
import { LoadingSpinner, CardLoading } from "@/components/ui/loading-state"
import { useSuccessNotification } from "@/components/ui/notification"

interface RiderRecommendationPanelProps {
  recommendations: RiderRecommendation[]
  onRiderSelect: (riderId: number) => void
  isLoading?: boolean
  selectedRiderId?: number
}

export default function RiderRecommendationPanel({
  recommendations,
  onRiderSelect,
  isLoading = false,
  selectedRiderId
}: RiderRecommendationPanelProps) {
  const [confirmingRiderId, setConfirmingRiderId] = useState<number | null>(null)
  const showSuccess = useSuccessNotification()

  const handleRiderSelect = (riderId: number) => {
    setConfirmingRiderId(riderId)
  }

  const handleConfirmSelection = () => {
    if (confirmingRiderId) {
      const selectedRider = recommendations.find(r => r.riderId === confirmingRiderId)
      onRiderSelect(confirmingRiderId)
      setConfirmingRiderId(null)
      
      if (selectedRider) {
        showSuccess(
          'Rider Selected',
          `${selectedRider.riderName} has been assigned to this order.`
        )
      }
    }
  }

  const handleCancelSelection = () => {
    setConfirmingRiderId(null)
  }

  const getScoreColor = (score: number) => {
    if (score >= 90) return "text-green-600"
    if (score >= 75) return "text-yellow-600"
    return "text-red-600"
  }

  const getScoreBadgeVariant = (score: number) => {
    if (score >= 90) return "default"
    if (score >= 75) return "secondary"
    return "destructive"
  }

  const calculateOverallScore = (rider: RiderRecommendation) => {
    // Weighted calculation: proximity 40%, OTD 35%, performance 25%
    return Math.round(
      (rider.proximityScore * 0.4) + 
      (rider.otdScore * 0.35) + 
      (rider.performanceScore * 0.25)
    )
  }

  if (isLoading) {
    return (
      <CardLoading 
        title="Finding Recommended Riders"
        message="Analyzing rider proximity, performance, and availability..."
        lines={3}
      />
    )
  }

  if (!recommendations || recommendations.length === 0) {
    return (
      <Card className="velvoro-card-elevated">
        <CardHeader className="pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-yellow-500/20 border border-yellow-500/30">
              <User className="h-5 w-5 text-yellow-400" />
            </div>
            <div>
              <CardTitle className="text-lg text-foreground">Recommended Riders</CardTitle>
              <CardDescription className="text-muted-foreground">No riders available for assignment</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <div className="p-4 rounded-full bg-yellow-500/10 w-fit mx-auto mb-4">
              <User className="h-12 w-12 text-yellow-400" />
            </div>
            <p className="text-foreground font-medium mb-1">No available riders found</p>
            <p className="text-sm text-muted-foreground">Try adjusting the pickup location or check back later.</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <ErrorBoundary>
      <Card className="velvoro-card-elevated">
        <CardHeader className="pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-blue-500/20 border border-blue-500/30">
              <User className="h-5 w-5 text-blue-400" />
            </div>
            <div>
              <CardTitle className="text-lg text-foreground">Recommended Riders</CardTitle>
              <CardDescription className="text-muted-foreground">
                Select the best rider for this order based on proximity and performance
              </CardDescription>
            </div>
          </div>
        </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {recommendations.map((rider, index) => {
            const overallScore = calculateOverallScore(rider)
            const isSelected = selectedRiderId === rider.riderId
            const isConfirming = confirmingRiderId === rider.riderId
            
            return (
              <div
                key={rider.riderId}
                className={`p-4 border rounded-lg transition-all ${
                  isSelected 
                    ? "border-green-500 bg-green-50" 
                    : isConfirming
                    ? "border-blue-500 bg-blue-50"
                    : "border-gray-200 hover:border-gray-300 hover:bg-gray-50"
                }`}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                        <User className="h-5 w-5 text-blue-600" />
                      </div>
                      {index === 0 && (
                        <div className="absolute -top-1 -right-1">
                          <Badge variant="default" className="text-xs px-1 py-0">
                            #1
                          </Badge>
                        </div>
                      )}
                    </div>
                    <div>
                      <h3 className="font-semibold text-lg">{rider.riderName}</h3>
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <MapPin className="h-3 w-3" />
                        <span>{rider.currentLocation}</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="text-right">
                    <Badge 
                      variant={getScoreBadgeVariant(overallScore)}
                      className="mb-1"
                    >
                      {overallScore}% Match
                    </Badge>
                    <div className="flex items-center gap-1 text-sm text-gray-600">
                      <Clock className="h-3 w-3" />
                      <span>ETA: {rider.estimatedArrival}</span>
                    </div>
                  </div>
                </div>

                {/* Performance Metrics */}
                <div className="grid grid-cols-3 gap-4 mb-4">
                  <div className="text-center">
                    <div className="flex items-center justify-center gap-1 mb-1">
                      <MapPin className="h-3 w-3 text-blue-500" />
                      <span className="text-xs font-medium text-gray-600">Proximity</span>
                    </div>
                    <div className={`text-sm font-semibold ${getScoreColor(rider.proximityScore)}`}>
                      {rider.proximityScore}%
                    </div>
                  </div>
                  
                  <div className="text-center">
                    <div className="flex items-center justify-center gap-1 mb-1">
                      <Clock className="h-3 w-3 text-green-500" />
                      <span className="text-xs font-medium text-gray-600">OTD Score</span>
                    </div>
                    <div className={`text-sm font-semibold ${getScoreColor(rider.otdScore)}`}>
                      {rider.otdScore}%
                    </div>
                  </div>
                  
                  <div className="text-center">
                    <div className="flex items-center justify-center gap-1 mb-1">
                      <TrendingUp className="h-3 w-3 text-purple-500" />
                      <span className="text-xs font-medium text-gray-600">Performance</span>
                    </div>
                    <div className={`text-sm font-semibold ${getScoreColor(rider.performanceScore)}`}>
                      {rider.performanceScore}%
                    </div>
                  </div>
                </div>

                {/* Availability Status */}
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${
                      rider.isAvailable ? "bg-green-500" : "bg-red-500"
                    }`} />
                    <span className="text-sm text-gray-600">
                      {rider.isAvailable ? "Available now" : "Currently busy"}
                    </span>
                  </div>
                  
                  {index === 0 && (
                    <div className="flex items-center gap-1">
                      <Star className="h-3 w-3 text-yellow-500 fill-current" />
                      <span className="text-xs text-gray-600">Best match</span>
                    </div>
                  )}
                </div>

                {/* Action Buttons */}
                <div className="flex gap-2">
                  {isSelected ? (
                    <div className="flex items-center gap-2 text-green-600 font-medium">
                      <CheckCircle className="h-4 w-4" />
                      <span>Selected</span>
                    </div>
                  ) : isConfirming ? (
                    <div className="flex gap-2 w-full">
                      <Button 
                        onClick={handleConfirmSelection}
                        size="sm"
                        className="flex-1"
                      >
                        Confirm Assignment
                      </Button>
                      <Button 
                        onClick={handleCancelSelection}
                        variant="outline"
                        size="sm"
                        className="flex-1"
                      >
                        Cancel
                      </Button>
                    </div>
                  ) : (
                    <Button 
                      onClick={() => handleRiderSelect(rider.riderId)}
                      variant={index === 0 ? "default" : "outline"}
                      size="sm"
                      className="w-full"
                      disabled={!rider.isAvailable}
                    >
                      {index === 0 ? "Assign Best Match" : "Assign Rider"}
                    </Button>
                  )}
                </div>
              </div>
            )
          })}
        </div>

        {/* Summary Footer */}
        <div className="mt-6 pt-4 border-t border-gray-200">
          <div className="flex items-center justify-between text-sm text-gray-600">
            <span>Showing {recommendations.length} available riders</span>
            <span>Recommendations updated in real-time</span>
          </div>
        </div>
      </CardContent>
    </Card>
    </ErrorBoundary>
  )
}