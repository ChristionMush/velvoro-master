"use client"

import { GoogleMap, LoadScript, Marker, InfoWindow } from '@react-google-maps/api'
import { useState } from "react"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { MapPin, Navigation, Package, Clock, User } from "lucide-react"

interface Order {
  id: string
  orderNumber: string
  rider: string
  riderId: string
  customer: string
  address: string
  status: string
  estimatedTime: string
  distance: string
  location: { lat: number; lng: number }
  parcels: number
  priority: string
}

interface LiveOrderMapProps {
  orders: Order[]
  selectedOrder: Order | null
  onOrderSelect: (order: Order) => void
}

const containerStyle = {
  width: '100%',
  height: '100%',
  minHeight: '400px',
}

const defaultCenter = {
  lat: -26.2041,
  lng: 28.0473,
}

export default function LiveOrderMap({
  orders,
  selectedOrder,
  onOrderSelect,
}: LiveOrderMapProps) {
  const [zoom, setZoom] = useState(12)
  const [mapRef, setMapRef] = useState<google.maps.Map | null>(null)

  const getStatusColor = (status: string) => {
    switch (status) {
      case "collecting":
        return "#0EA5E9" // sky-500
      case "in_transit":
        return "#F59E0B" // yellow
      case "delivered":
        return "#10B981" // green
      case "delayed":
        return "#EF4444" // red
      default:
        return "#6B7280" // gray
    }
  }

  const getRiderIcon = (status: string) => {
    switch (status) {
      case "collecting":
        return "📦"
      case "in_transit":
        return "🚴"
      case "delivered":
        return "✅"
      case "delayed":
        return "⚠️"
      default:
        return "📍"
    }
  }

  return (
    <div className="relative h-full flex flex-col bg-gray-900/50 rounded-lg overflow-hidden">
      {/* Map Container - Takes full available height with padding */}
      <div className="flex-1 min-h-[400px] rounded-lg overflow-hidden border border-border/50 m-3">
        <LoadScript googleMapsApiKey={process.env.GOOGLE_MAPS_API_KEY!}>
          <GoogleMap
            mapContainerStyle={containerStyle}
            center={selectedOrder?.location || defaultCenter}
            zoom={zoom}
            options={{
              styles: [
                {
                  featureType: "all",
                  elementType: "geometry",
                  stylers: [{ color: "#1a1a1a" }]
                },
                {
                  featureType: "all",
                  elementType: "labels.text.fill",
                  stylers: [{ color: "#ffffff" }]
                },
                {
                  featureType: "all",
                  elementType: "labels.text.stroke",
                  stylers: [{ color: "#000000" }]
                },
                {
                  featureType: "road",
                  elementType: "geometry",
                  stylers: [{ color: "#2d2d2d" }]
                },
                {
                  featureType: "water",
                  elementType: "geometry",
                  stylers: [{ color: "#0f172a" }]
                }
              ],
              disableDefaultUI: false,
              zoomControl: true,
              mapTypeControl: false,
              scaleControl: true,
              streetViewControl: false,
              rotateControl: false,
              fullscreenControl: true
            }}
          >
          {/* All Order Markers */}
          {orders.map((order) => (
            <Marker
              key={order.id}
              position={order.location}
              label={{
                text: getRiderIcon(order.status),
                fontSize: '20px',
              }}
              onClick={() => onOrderSelect(order)}
              animation={selectedOrder?.id === order.id ? google.maps.Animation.BOUNCE : undefined}
            />
          ))}

          {/* Selected Order InfoWindow */}
          {selectedOrder && (
            <InfoWindow
              position={selectedOrder.location}
              onCloseClick={() => onOrderSelect(null)}
            >
              <div className="bg-gray-900 text-white p-3 rounded-lg min-w-[200px]">
                <div className="font-semibold text-base mb-2 text-white">{selectedOrder.orderNumber}</div>
                <div className="space-y-1 mb-3">
                  <div className="flex items-center gap-2 text-sm">
                    <User className="h-3 w-3 text-blue-400" />
                    <span className="text-gray-200">{selectedOrder.rider}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <MapPin className="h-3 w-3 text-green-400" />
                    <span className="text-gray-200">{selectedOrder.customer}</span>
                  </div>
                </div>
                <div className="flex justify-between items-center">
                  <Badge
                    className="text-xs font-medium px-2 py-1"
                    style={{
                      backgroundColor: getStatusColor(selectedOrder.status),
                      color: 'white',
                      border: 'none'
                    }}
                  >
                    {selectedOrder.status.replace('_', ' ').toUpperCase()}
                  </Badge>
                  <div className="text-sm font-semibold text-blue-400">
                    {selectedOrder.estimatedTime}
                  </div>
                </div>
              </div>
            </InfoWindow>
          )}
          </GoogleMap>
        </LoadScript>
      </div>

      {/* Map Statistics - Enhanced styling */}
      <div className="mt-3 grid grid-cols-2 lg:grid-cols-4 gap-2 flex-shrink-0 px-2 pb-2">
        <Card className="p-2 bg-yellow-500/10 border-yellow-500/20">
          <div className="flex items-center gap-2">
            <Package className="h-4 w-4 text-yellow-400" />
            <div>
              <div className="text-xs font-medium text-yellow-400">Collecting</div>
              <div className="text-sm font-bold text-foreground">{orders.filter((o) => o.status === "collecting").length}</div>
            </div>
          </div>
        </Card>

        <Card className="p-2 bg-blue-500/10 border-blue-500/20">
          <div className="flex items-center gap-2">
            <Navigation className="h-4 w-4 text-blue-400" />
            <div>
              <div className="text-xs font-medium text-blue-400">In Transit</div>
              <div className="text-sm font-bold text-foreground">{orders.filter((o) => o.status === "in_transit").length}</div>
            </div>
          </div>
        </Card>

        <Card className="p-2 bg-green-500/10 border-green-500/20">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-green-400" />
            <div>
              <div className="text-xs font-medium text-green-400">Delivered</div>
              <div className="text-sm font-bold text-foreground">{orders.filter((o) => o.status === "delivered").length}</div>
            </div>
          </div>
        </Card>

        <Card className="p-2 bg-primary/10 border-primary/20">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-primary" />
            <div>
              <div className="text-xs font-medium text-primary">Total Orders</div>
              <div className="text-sm font-bold text-foreground">{orders.length}</div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  )
}
