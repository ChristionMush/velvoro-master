'use client';

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, Save, AlertCircle, CheckCircle } from 'lucide-react';

interface PickupTimeoutSetting {
  id: number;
  storeId: number;
  settingKey: string;
  settingValue: string;
  updatedBy: number;
  updatedAt: string;
  storeName: string;
  updatedByName?: string;
}

interface PickupTimeoutSettingsProps {
  userRole: string;
  userStoreId?: number;
  onSettingUpdated?: (setting: PickupTimeoutSetting) => void;
}

export function PickupTimeoutSettings({ 
  userRole, 
  userStoreId, 
  onSettingUpdated 
}: PickupTimeoutSettingsProps) {
  const [settings, setSettings] = useState<PickupTimeoutSetting[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [editValues, setEditValues] = useState<Record<number, string>>({});

  // Load settings on component mount
  useEffect(() => {
    loadSettings();
  }, [userStoreId]);

  const loadSettings = async () => {
    try {
      setLoading(true);
      setError(null);

      const token = localStorage.getItem('token');
      if (!token) {
        setError('Authentication required');
        return;
      }

      const params = new URLSearchParams();
      if (userStoreId) {
        params.append('storeId', userStoreId.toString());
      }

      const response = await fetch(`/api/settings/pickup-timeout?${params}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to load settings');
      }

      const data = await response.json();
      setSettings(data.data.timeoutSettings);

      // Initialize edit values
      const initialValues: Record<number, string> = {};
      data.data.timeoutSettings.forEach((setting: PickupTimeoutSetting) => {
        initialValues[setting.storeId] = setting.settingValue;
      });
      setEditValues(initialValues);

    } catch (err) {
      console.error('Error loading settings:', err);
      setError(err instanceof Error ? err.message : 'Failed to load settings');
    } finally {
      setLoading(false);
    }
  };

  const updateTimeout = async (storeId: number, timeoutMinutes: string) => {
    try {
      setSaving(storeId);
      setError(null);
      setSuccess(null);

      const token = localStorage.getItem('token');
      if (!token) {
        setError('Authentication required');
        return;
      }

      const timeout = parseInt(timeoutMinutes);
      if (isNaN(timeout) || timeout < 5 || timeout > 120) {
        setError('Timeout must be between 5 and 120 minutes');
        return;
      }

      const response = await fetch('/api/settings/pickup-timeout', {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          storeId,
          timeoutMinutes: timeout,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to update timeout');
      }

      const data = await response.json();
      setSuccess(data.data.message);

      // Update local state
      setSettings(prev => prev.map(setting => 
        setting.storeId === storeId 
          ? { ...setting, settingValue: timeout.toString(), updatedAt: new Date().toISOString() }
          : setting
      ));

      // Call callback if provided
      if (onSettingUpdated) {
        onSettingUpdated(data.data.setting);
      }

      // Clear success message after 3 seconds
      setTimeout(() => setSuccess(null), 3000);

    } catch (err) {
      console.error('Error updating timeout:', err);
      setError(err instanceof Error ? err.message : 'Failed to update timeout');
    } finally {
      setSaving(null);
    }
  };

  const handleInputChange = (storeId: number, value: string) => {
    setEditValues(prev => ({
      ...prev,
      [storeId]: value
    }));
  };

  const hasChanges = (storeId: number) => {
    const setting = settings.find(s => s.storeId === storeId);
    return setting && editValues[storeId] !== setting.settingValue;
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center p-6">
          <Loader2 className="h-6 w-6 animate-spin mr-2" />
          Loading timeout settings...
        </CardContent>
      </Card>
    );
  }

  if (!['otl', 'regional', 'admin'].includes(userRole)) {
    return (
      <Card>
        <CardContent className="p-6">
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              You don't have permission to view or modify timeout settings.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Pickup Timeout Settings</CardTitle>
          <CardDescription>
            Configure how long riders have to pick up orders before alerts are triggered.
            Timeout must be between 5 and 120 minutes.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {success && (
            <Alert>
              <CheckCircle className="h-4 w-4" />
              <AlertDescription>{success}</AlertDescription>
            </Alert>
          )}

          {settings.length === 0 ? (
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                No timeout settings found. Default timeout of 20 minutes will be used.
              </AlertDescription>
            </Alert>
          ) : (
            <div className="space-y-4">
              {settings.map((setting) => (
                <div key={setting.storeId} className="flex items-center space-x-4 p-4 border rounded-lg">
                  <div className="flex-1">
                    <Label htmlFor={`timeout-${setting.storeId}`} className="text-sm font-medium">
                      {setting.storeName}
                    </Label>
                    <p className="text-xs text-muted-foreground mt-1">
                      Last updated: {new Date(setting.updatedAt).toLocaleString()}
                      {setting.updatedByName && ` by ${setting.updatedByName}`}
                    </p>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Input
                      id={`timeout-${setting.storeId}`}
                      type="number"
                      min="5"
                      max="120"
                      value={editValues[setting.storeId] || setting.settingValue}
                      onChange={(e) => handleInputChange(setting.storeId, e.target.value)}
                      className="w-20"
                      disabled={saving === setting.storeId}
                    />
                    <span className="text-sm text-muted-foreground">minutes</span>
                    
                    <Button
                      size="sm"
                      onClick={() => updateTimeout(setting.storeId, editValues[setting.storeId] || setting.settingValue)}
                      disabled={saving === setting.storeId || !hasChanges(setting.storeId)}
                    >
                      {saving === setting.storeId ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Save className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="mt-4 p-4 bg-muted rounded-lg">
            <h4 className="text-sm font-medium mb-2">How it works:</h4>
            <ul className="text-sm text-muted-foreground space-y-1">
              <li>• When an order is assigned to a rider, a pickup timer starts</li>
              <li>• If the rider doesn't confirm pickup within the timeout period, an alert is triggered</li>
              <li>• Controllers will be notified to take corrective action</li>
              <li>• Timeout can be adjusted based on store location and typical pickup patterns</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}