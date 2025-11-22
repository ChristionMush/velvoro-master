"use client"

import React, { useState, useEffect } from 'react'
import { ActionLog, LogFilter, ActionLogResponse, ACTION_TYPES, RESOURCE_TYPES, USER_ROLES } from '@/lib/types/action-log'

interface ActionLogViewerProps {
  className?: string
  initialFilters?: Partial<LogFilter>
  showFilters?: boolean
  maxHeight?: string
}

export function ActionLogViewer({ 
  className = '', 
  initialFilters = {}, 
  showFilters = true,
  maxHeight = '600px'
}: ActionLogViewerProps) {
  const [logs, setLogs] = useState<ActionLog[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<LogFilter>({
    limit: 50,
    offset: 0,
    ...initialFilters
  })
  const [totalCount, setTotalCount] = useState(0)
  const [hasMore, setHasMore] = useState(false)

  // Load logs when filters change
  useEffect(() => {
    loadLogs()
  }, [filters])

  const loadLogs = async (append = false) => {
    try {
      setLoading(true)
      setError(null)

      const searchParams = new URLSearchParams()
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          if (key === 'startDate' || key === 'endDate') {
            searchParams.append(key, (value as Date).toISOString())
          } else {
            searchParams.append(key, value.toString())
          }
        }
      })

      const response = await fetch(`/api/logs/actions?${searchParams}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      })

      if (!response.ok) {
        throw new Error('Failed to load action logs')
      }

      const result: ActionLogResponse = await response.json()
      
      if (result.success) {
        if (append) {
          setLogs(prev => [...prev, ...result.data])
        } else {
          setLogs(result.data)
        }
        setTotalCount(result.totalCount)
        setHasMore(result.hasMore)
      } else {
        throw new Error(result.error || 'Failed to load logs')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }

  const handleFilterChange = (key: keyof LogFilter, value: any) => {
    setFilters(prev => ({
      ...prev,
      [key]: value,
      offset: 0 // Reset pagination when filters change
    }))
  }

  const loadMore = () => {
    if (!hasMore || loading) return
    
    setFilters(prev => ({
      ...prev,
      offset: (prev.offset || 0) + (prev.limit || 50)
    }))
  }

  const clearFilters = () => {
    setFilters({
      limit: 50,
      offset: 0,
      ...initialFilters
    })
  }

  const formatDetails = (details: Record<string, any> | undefined) => {
    if (!details) return null
    
    const importantKeys = ['orderNumber', 'title', 'statusTransition', 'previousStatus', 'newStatus', 'riderId']
    const importantDetails = Object.entries(details)
      .filter(([key]) => importantKeys.includes(key))
      .slice(0, 3)

    if (importantDetails.length === 0) return null

    return (
      <div className="text-xs text-muted-foreground mt-1">
        {importantDetails.map(([key, value]) => (
          <span key={key} className="mr-3">
            <span className="font-medium">{key}:</span> {String(value)}
          </span>
        ))}
      </div>
    )
  }

  return (
    <div className={`velvoro-card-elevated ${className}`}>
      {/* Header */}
      <div className="px-6 py-4 border-b border-border">
        <h3 className="text-lg font-medium text-foreground">Action Logs</h3>
        <p className="text-sm text-muted-foreground mt-1">
          {totalCount > 0 ? `Showing ${logs.length} of ${totalCount} entries` : 'No entries found'}
        </p>
      </div>

      {/* Filters */}
      {showFilters && (
        <div className="px-6 py-4 bg-accent/30 border-b border-border">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">
                Action Type
              </label>
              <select
                value={filters.actionType || ''}
                onChange={(e) => handleFilterChange('actionType', e.target.value || undefined)}
                className="w-full px-3 py-2 border border-input bg-background text-foreground rounded-md text-sm"
              >
                <option value="">All Actions</option>
                {ACTION_TYPES.map(type => (
                  <option key={type} value={type}>
                    {type.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-1">
                Resource Type
              </label>
              <select
                value={filters.resourceType || ''}
                onChange={(e) => handleFilterChange('resourceType', e.target.value || undefined)}
                className="w-full px-3 py-2 border border-input bg-background text-foreground rounded-md text-sm"
              >
                <option value="">All Resources</option>
                {RESOURCE_TYPES.map(type => (
                  <option key={type} value={type}>
                    {type.charAt(0).toUpperCase() + type.slice(1)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-1">
                User Role
              </label>
              <select
                value={filters.userRole || ''}
                onChange={(e) => handleFilterChange('userRole', e.target.value || undefined)}
                className="w-full px-3 py-2 border border-input bg-background text-foreground rounded-md text-sm"
              >
                <option value="">All Roles</option>
                {USER_ROLES.map(role => (
                  <option key={role} value={role}>
                    {role.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-1">
                Resource ID
              </label>
              <input
                type="text"
                value={filters.resourceId || ''}
                onChange={(e) => handleFilterChange('resourceId', e.target.value || undefined)}
                placeholder="e.g., order ID"
                className="w-full px-3 py-2 border border-input bg-background text-foreground rounded-md text-sm"
              />
            </div>
          </div>

          <div className="flex justify-between items-center mt-4">
            <div className="flex space-x-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  Start Date
                </label>
                <input
                  type="date"
                  value={filters.startDate ? filters.startDate.toISOString().split('T')[0] : ''}
                  onChange={(e) => handleFilterChange('startDate', e.target.value ? new Date(e.target.value) : undefined)}
                  className="px-3 py-2 border border-input bg-background text-foreground rounded-md text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  End Date
                </label>
                <input
                  type="date"
                  value={filters.endDate ? filters.endDate.toISOString().split('T')[0] : ''}
                  onChange={(e) => handleFilterChange('endDate', e.target.value ? new Date(e.target.value) : undefined)}
                  className="px-3 py-2 border border-input bg-background text-foreground rounded-md text-sm"
                />
              </div>
            </div>
            
            <button
              onClick={clearFilters}
              className="px-4 py-2 text-sm text-muted-foreground hover:text-foreground border border-input rounded-md hover:bg-accent"
            >
              Clear Filters
            </button>
          </div>
        </div>
      )}

      {/* Error State */}
      {error && (
        <div className="px-6 py-4 bg-destructive/10 border-b border-destructive/20">
          <p className="text-sm text-destructive">{error}</p>
        </div>
      )}

      {/* Logs List */}
      <div className="overflow-auto" style={{ maxHeight }}>
        {loading && logs.length === 0 ? (
          <div className="px-6 py-8 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
            <p className="text-sm text-muted-foreground mt-2">Loading logs...</p>
          </div>
        ) : logs.length === 0 ? (
          <div className="px-6 py-8 text-center">
            <p className="text-sm text-muted-foreground">No action logs found</p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {logs.map((log, index) => (
              <div key={`${log.id}-${index}`} className="px-6 py-4 hover:bg-accent/50">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-2">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary/20 text-primary">
                        {log.actionDisplayName || log.actionType}
                      </span>
                      <span className="text-sm text-muted-foreground">
                        by {log.userName || `User ${log.userId}`}
                      </span>
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-accent text-foreground">
                        {log.userRole}
                      </span>
                    </div>
                    
                    <div className="mt-1 flex items-center space-x-4 text-sm text-muted-foreground">
                      {log.resourceType && (
                        <span>
                          <span className="font-medium">Resource:</span> {log.resourceType}
                          {log.resourceId && ` #${log.resourceId}`}
                        </span>
                      )}
                      {log.ipAddress && (
                        <span>
                          <span className="font-medium">IP:</span> {log.ipAddress}
                        </span>
                      )}
                    </div>

                    {formatDetails(log.details)}
                  </div>
                  
                  <div className="text-right text-sm text-muted-foreground">
                    <div>{log.timeAgo || new Date(log.timestamp).toLocaleString()}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Load More */}
        {hasMore && (
          <div className="px-6 py-4 border-t border-border text-center">
            <button
              onClick={loadMore}
              disabled={loading}
              className="px-4 py-2 text-sm text-primary hover:text-primary/80 disabled:text-muted-foreground"
            >
              {loading ? 'Loading...' : 'Load More'}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}