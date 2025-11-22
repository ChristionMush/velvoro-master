"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Slider } from "@/components/ui/slider"
import { Badge } from "@/components/ui/badge"
import { 
  Bell, 
  Mail, 
  MessageSquare, 
  Smartphone, 
  Settings, 
  Save, 
  RefreshCw,
  CheckCircle,
  AlertCircle
} from "lucide-react"
import { NotificationSettings } from "@/lib/services/notification-preferences-service"

interface NotificationPreferencesPanelProps {
  userId: number
  userRole: string
  token: string
  onPreferencesChange?: (preferences: NotificationSettings) => void
  className?: string
}

interface SaveState {
  isSaving: boolean
  lastSaved: Date | null
  error: string | null
}

export default function NotificationPreferencesPanel({
  userId,
  userRole,
  token,
  onPreferencesChange,
  className = ""
}: NotificationPreferencesPanelProps) {
  const [preferences, setPreferences] = useState<NotificationSettings | null>(null)
  const [loading, setLoading] = useState(true)
  const [saveState, setSaveState] = useState<SaveState>({
    isSaving: false,
    lastSaved: null,
    error: null
  })

  // Load user preferences
  useEffect(() => {
    loadPreferences()
  }, [userId, token])

  const loadPreferences = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/notifications/preferences', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      })

      if (!response.ok) {
        throw new Error('Failed to load preferences')
      }

      const data = await response.json()
      if (data.success) {
        setPreferences(data.data.preferences)
      } else {
        throw new Error(data.error || 'Failed to load preferences')
      }
    } catch (error) {
      console.error('Error loading preferences:', error)
      setSaveState(prev => ({ 
        ...prev, 
        error: error instanceof Error ? error.message : 'Failed to load preferences' 
      }))
    } finally {
      setLoading(false)
    }
  }

  const savePreferences = async () => {
    if (!preferences) return

    try {
      setSaveState(prev => ({ ...prev, isSaving: true, error: null }))

      const response = await fetch('/api/notifications/preferences', {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ preferences })
      })

      if (!response.ok) {
        throw new Error('Failed to save preferences')
      }

      const data = await response.json()
      if (data.success) {
        setSaveState(prev => ({ 
          ...prev, 
          isSaving: false, 
          lastSaved: new Date(),
          error: null 
        }))
        onPreferencesChange?.(preferences)
      } else {
        throw new Error(data.error || 'Failed to save preferences')
      }
    } catch (error) {
      console.error('Error saving preferences:', error)
      setSaveState(prev => ({ 
        ...prev, 
        isSaving: false,
        error: error instanceof Error ? error.message : 'Failed to save preferences' 
      }))
    }
  }

  const updatePreference = (
    category: keyof NotificationSettings,
    key: string,
    value: boolean | number | string[]
  ) => {
    if (!preferences) return

    setPreferences(prev => ({
      ...prev!,
      [category]: {
        ...prev![category],
        [key]: value
      }
    }))
  }

  const getChannelIcon = (channel: string) => {
    switch (channel) {
      case 'websocket':
        return <Bell className="h-4 w-4" />
      case 'email':
        return <Mail className="h-4 w-4" />
      case 'sms':
        return <MessageSquare className="h-4 w-4" />
      case 'push':
        return <Smartphone className="h-4 w-4" />
      default:
        return <Bell className="h-4 w-4" />
    }
  }

  const getChannelLabel = (channel: string) => {
    switch (channel) {
      case 'websocket':
        return 'Real-time'
      case 'email':
        return 'Email'
      case 'sms':
        return 'SMS'
      case 'push':
        return 'Push'
      default:
        return channel
    }
  }

  if (loading) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Notification Preferences
          </CardTitle>
          <CardDescription>Loading your notification settings...</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <RefreshCw className="h-6 w-6 animate-spin text-gray-400" />
          </div>
        </CardContent>
      </Card>
    )
  }

  if (!preferences) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Notification Preferences
          </CardTitle>
          <CardDescription>Failed to load notification settings</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <AlertCircle className="h-8 w-8 mx-auto mb-2 text-red-500" />
            <p className="text-sm text-gray-600 mb-4">
              {saveState.error || 'Unable to load your notification preferences'}
            </p>
            <Button onClick={loadPreferences} variant="outline">
              <RefreshCw className="h-4 w-4 mr-2" />
              Retry
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Settings className="h-5 w-5" />
          Notification Preferences
          {saveState.lastSaved && (
            <Badge variant="outline" className="ml-auto">
              <CheckCircle className="h-3 w-3 mr-1" />
              Saved
            </Badge>
          )}
        </CardTitle>
        <CardDescription>
          Customize how you receive notifications for different events
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Pickup Alerts */}
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-blue-500" />
            <h3 className="font-medium">Pickup Alerts</h3>
          </div>
          <div className="pl-7 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {getChannelIcon('websocket')}
                <Label htmlFor="pickup-websocket">Real-time notifications</Label>
              </div>
              <Switch
                id="pickup-websocket"
                checked={preferences.pickupAlerts.websocket}
                onCheckedChange={(checked) => 
                  updatePreference('pickupAlerts', 'websocket', checked)
                }
              />
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {getChannelIcon('email')}
                <Label htmlFor="pickup-email">Email notifications</Label>
              </div>
              <Switch
                id="pickup-email"
                checked={preferences.pickupAlerts.email}
                onCheckedChange={(checked) => 
                  updatePreference('pickupAlerts', 'email', checked)
                }
                disabled={!['otl', 'admin'].includes(userRole)}
              />
            </div>
            <div className="space-y-2">
              <Label>Alert threshold: {preferences.pickupAlerts.threshold} minutes</Label>
              <Slider
                value={[preferences.pickupAlerts.threshold]}
                onValueChange={([value]) => 
                  updatePreference('pickupAlerts', 'threshold', value)
                }
                min={5}
                max={60}
                step={5}
                className="w-full"
              />
              <div className="flex justify-between text-xs text-gray-500">
                <span>5 min</span>
                <span>60 min</span>
              </div>
            </div>
          </div>
        </div>

        {/* Order Status Changes */}
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <RefreshCw className="h-5 w-5 text-blue-500" />
            <h3 className="font-medium">Order Status Changes</h3>
          </div>
          <div className="pl-7 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {getChannelIcon('websocket')}
                <Label htmlFor="order-websocket">Real-time notifications</Label>
              </div>
              <Switch
                id="order-websocket"
                checked={preferences.orderStatusChanges.websocket}
                onCheckedChange={(checked) => 
                  updatePreference('orderStatusChanges', 'websocket', checked)
                }
              />
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {getChannelIcon('email')}
                <Label htmlFor="order-email">Email notifications</Label>
              </div>
              <Switch
                id="order-email"
                checked={preferences.orderStatusChanges.email}
                onCheckedChange={(checked) => 
                  updatePreference('orderStatusChanges', 'email', checked)
                }
              />
            </div>
          </div>
        </div>

        {/* Rider Updates */}
        {['controller', 'otl', 'admin'].includes(userRole) && (
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Smartphone className="h-5 w-5 text-green-500" />
              <h3 className="font-medium">Rider Updates</h3>
            </div>
            <div className="pl-7 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {getChannelIcon('websocket')}
                  <Label htmlFor="rider-websocket">Real-time notifications</Label>
                </div>
                <Switch
                  id="rider-websocket"
                  checked={preferences.riderUpdates.websocket}
                  onCheckedChange={(checked) => 
                    updatePreference('riderUpdates', 'websocket', checked)
                  }
                />
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Label htmlFor="rider-availability">Availability changes</Label>
                </div>
                <Switch
                  id="rider-availability"
                  checked={preferences.riderUpdates.availabilityChanges}
                  onCheckedChange={(checked) => 
                    updatePreference('riderUpdates', 'availabilityChanges', checked)
                  }
                />
              </div>
            </div>
          </div>
        )}

        {/* System Alerts */}
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Settings className="h-5 w-5 text-purple-500" />
            <h3 className="font-medium">System Alerts</h3>
          </div>
          <div className="pl-7 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {getChannelIcon('websocket')}
                <Label htmlFor="system-websocket">Real-time notifications</Label>
              </div>
              <Switch
                id="system-websocket"
                checked={preferences.systemAlerts.websocket}
                onCheckedChange={(checked) => 
                  updatePreference('systemAlerts', 'websocket', checked)
                }
              />
            </div>
            {['otl', 'admin'].includes(userRole) && (
              <>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {getChannelIcon('email')}
                    <Label htmlFor="system-email">Email notifications</Label>
                  </div>
                  <Switch
                    id="system-email"
                    checked={preferences.systemAlerts.email}
                    onCheckedChange={(checked) => 
                      updatePreference('systemAlerts', 'email', checked)
                    }
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Label htmlFor="system-maintenance">Maintenance notices</Label>
                  </div>
                  <Switch
                    id="system-maintenance"
                    checked={preferences.systemAlerts.maintenanceNotices}
                    onCheckedChange={(checked) => 
                      updatePreference('systemAlerts', 'maintenanceNotices', checked)
                    }
                  />
                </div>
              </>
            )}
            {userRole === 'admin' && (
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Label htmlFor="system-errors">System error alerts</Label>
                </div>
                <Switch
                  id="system-errors"
                  checked={preferences.systemAlerts.systemErrors}
                  onCheckedChange={(checked) => 
                    updatePreference('systemAlerts', 'systemErrors', checked)
                  }
                />
              </div>
            )}
          </div>
        </div>

        {/* Save Button */}
        <div className="flex items-center justify-between pt-4 border-t">
          <div className="text-sm text-gray-500">
            {saveState.lastSaved && (
              <span>Last saved: {saveState.lastSaved.toLocaleTimeString()}</span>
            )}
            {saveState.error && (
              <span className="text-red-500">{saveState.error}</span>
            )}
          </div>
          <Button 
            onClick={savePreferences}
            disabled={saveState.isSaving}
          >
            {saveState.isSaving ? (
              <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Save className="h-4 w-4 mr-2" />
            )}
            {saveState.isSaving ? 'Saving...' : 'Save Preferences'}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}