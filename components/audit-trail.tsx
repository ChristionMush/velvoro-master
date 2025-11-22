"use client"

import React, { useState, useEffect } from 'react'
import { ActionLog, AuditTrailResponse } from '@/lib/types/action-log'

interface AuditTrailProps {
  resourceType: string
  resourceId: string
  className?: string
  maxHeight?: string
  showHeader?: boolean
}

export function AuditTrail({ 
  resourceType, 
  resourceId, 
  className = '',
  maxHeight = '400px',
  showHeader = true
}: AuditTrailProps) {
  const [auditTrail, setAuditTrail] = useState<ActionLog[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (resourceType && resourceId) {
      loadAuditTrail()
    }
  }, [resourceType, resourceId])

  const loadAuditTrail = async () => {
    try {
      setLoading(true)
      setError(null)

      const response = await fetch(`/api/logs/audit-trail/${resourceType}/${resourceId}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      })

      if (!response.ok) {
        throw new Error('Failed to load audit trail')
      }

      const result: AuditTrailResponse = await response.json()
      
      if (result.success) {
        setAuditTrail(result.data.auditTrail)
      } else {
        throw new Error(result.error || 'Failed to load audit trail')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }

  const getActionIcon = (actionType: string) => {
    const iconMap: Record<string, string> = {
      'create_order': '➕',
      'assign_order': '👤',
      'queue_order': '⏳',
      'update_order_status': '🔄',
      'cancel_order': '❌',
      'pickup_timeout': '⏰',
      'reassign_order': '🔄',
      'login': '🔐',
      'logout': '🚪',
      'update_config': '⚙️',
      'view_logs': '👁️'
    }
    return iconMap[actionType] || '📝'
  }

  const getActionColor = (actionType: string) => {
    const colorMap: Record<string, string> = {
      'create_order': 'bg-green-100 text-green-800',
      'assign_order': 'bg-blue-100 text-blue-800',
      'queue_order': 'bg-yellow-100 text-yellow-800',
      'update_order_status': 'bg-purple-100 text-purple-800',
      'cancel_order': 'bg-red-100 text-red-800',
      'pickup_timeout': 'bg-blue-100 text-blue-800',
      'reassign_order': 'bg-indigo-100 text-indigo-800',
      'login': 'bg-gray-100 text-gray-800',
      'logout': 'bg-gray-100 text-gray-800',
      'update_config': 'bg-teal-100 text-teal-800',
      'view_logs': 'bg-gray-100 text-gray-800'
    }
    return colorMap[actionType] || 'bg-gray-100 text-gray-800'
  }

  if (loading) {
    return (
      <div className={`bg-white rounded-lg shadow ${className}`}>
        {showHeader && (
          <div className="px-4 py-3 border-b border-gray-200">
            <h4 className="text-sm font-medium text-gray-900">Audit Trail</h4>
          </div>
        )}
        <div className="px-4 py-8 text-center">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 mx-auto"></div>
          <p className="text-xs text-gray-500 mt-2">Loading audit trail...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className={`bg-white rounded-lg shadow ${className}`}>
        {showHeader && (
          <div className="px-4 py-3 border-b border-gray-200">
            <h4 className="text-sm font-medium text-gray-900">Audit Trail</h4>
          </div>
        )}
        <div className="px-4 py-4 bg-red-50">
          <p className="text-sm text-red-600">{error}</p>
        </div>
      </div>
    )
  }

  return (
    <div className={`bg-white rounded-lg shadow ${className}`}>
      {showHeader && (
        <div className="px-4 py-3 border-b border-gray-200">
          <h4 className="text-sm font-medium text-gray-900">
            Audit Trail
            <span className="ml-2 text-xs text-gray-500">
              ({auditTrail.length} entries)
            </span>
          </h4>
        </div>
      )}

      <div className="overflow-auto" style={{ maxHeight }}>
        {auditTrail.length === 0 ? (
          <div className="px-4 py-6 text-center">
            <p className="text-sm text-gray-500">No audit trail entries found</p>
          </div>
        ) : (
          <div className="relative">
            {/* Timeline line */}
            <div className="absolute left-8 top-0 bottom-0 w-0.5 bg-gray-200"></div>
            
            {auditTrail.map((entry, index) => (
              <div key={`${entry.id}-${index}`} className="relative px-4 py-3 hover:bg-gray-50">
                {/* Timeline dot */}
                <div className="absolute left-6 w-4 h-4 bg-white border-2 border-gray-300 rounded-full flex items-center justify-center text-xs">
                  {getActionIcon(entry.actionType)}
                </div>
                
                <div className="ml-8">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${getActionColor(entry.actionType)}`}>
                          {entry.actionDisplayName || entry.actionType}
                        </span>
                        <span className="text-xs text-gray-500">
                          by {entry.userName || `User ${entry.userId}`}
                        </span>
                      </div>
                      
                      {/* Action details */}
                      {entry.details && (
                        <div className="mt-1 text-xs text-gray-600">
                          {entry.details.statusTransition && (
                            <div>Status: {entry.details.statusTransition}</div>
                          )}
                          {entry.details.orderNumber && (
                            <div>Order: {entry.details.orderNumber}</div>
                          )}
                          {entry.details.riderId && (
                            <div>Rider ID: {entry.details.riderId}</div>
                          )}
                          {entry.details.assignmentType && (
                            <div>Assignment: {entry.details.assignmentType}</div>
                          )}
                        </div>
                      )}
                    </div>
                    
                    <div className="text-xs text-gray-500 text-right">
                      <div>{entry.timeAgo}</div>
                      <div className="text-xs text-gray-400">
                        {new Date(entry.timestamp).toLocaleTimeString()}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}