// React hook for managing real-time WebSocket notifications

import { useState, useEffect, useRef, useCallback } from 'react';
import { 
  NotificationMessage, 
  PickupAlertNotification, 
  OrderStatusNotification, 
  RiderUpdateNotification,
  ConnectionStatusNotification 
} from '../services/real-time-notification-service';

export interface UseRealTimeNotificationsOptions {
  token: string;
  autoConnect?: boolean;
  reconnectInterval?: number;
  maxReconnectAttempts?: number;
  onPickupAlert?: (notification: PickupAlertNotification) => void;
  onOrderStatusChange?: (notification: OrderStatusNotification) => void;
  onRiderUpdate?: (notification: RiderUpdateNotification) => void;
  onConnectionChange?: (status: 'connected' | 'disconnected' | 'error', message?: string) => void;
}

export interface NotificationState {
  isConnected: boolean;
  isConnecting: boolean;
  error: string | null;
  lastMessage: NotificationMessage | null;
  connectionAttempts: number;
}

export function useRealTimeNotifications(options: UseRealTimeNotificationsOptions) {
  const {
    token,
    autoConnect = true,
    reconnectInterval = 5000,
    maxReconnectAttempts = 10,
    onPickupAlert,
    onOrderStatusChange,
    onRiderUpdate,
    onConnectionChange
  } = options;

  const [state, setState] = useState<NotificationState>({
    isConnected: false,
    isConnecting: false,
    error: null,
    lastMessage: null,
    connectionAttempts: 0
  });

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const pingIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Get WebSocket URL
  const getWebSocketUrl = useCallback(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = window.location.host;
    return `${protocol}//${host}/api/ws/notifications?token=${encodeURIComponent(token)}`;
  }, [token]);

  // Handle incoming messages
  const handleMessage = useCallback((event: MessageEvent) => {
    try {
      const message: NotificationMessage = JSON.parse(event.data);
      
      setState(prev => ({ ...prev, lastMessage: message }));

      // Route message to appropriate handler
      switch (message.type) {
        case 'pickup_alert':
          onPickupAlert?.(message as PickupAlertNotification);
          break;
        case 'order_status_change':
          onOrderStatusChange?.(message as OrderStatusNotification);
          break;
        case 'rider_update':
          onRiderUpdate?.(message as RiderUpdateNotification);
          break;
        case 'connection_status':
          const statusMsg = message as ConnectionStatusNotification;
          if (statusMsg.data.status === 'connected') {
            setState(prev => ({ 
              ...prev, 
              isConnected: true, 
              isConnecting: false, 
              error: null,
              connectionAttempts: 0 
            }));
            onConnectionChange?.('connected', statusMsg.data.message);
          }
          break;
      }
    } catch (error) {
      console.error('Error parsing WebSocket message:', error);
    }
  }, [onPickupAlert, onOrderStatusChange, onRiderUpdate, onConnectionChange]);

  // Handle connection open
  const handleOpen = useCallback(() => {
    setState(prev => ({ 
      ...prev, 
      isConnected: true, 
      isConnecting: false, 
      error: null,
      connectionAttempts: 0 
    }));
    
    onConnectionChange?.('connected', 'WebSocket connected');

    // Start ping interval to keep connection alive
    pingIntervalRef.current = setInterval(() => {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: 'ping' }));
      }
    }, 30000); // Ping every 30 seconds
  }, [onConnectionChange]);

  // Handle connection close
  const handleClose = useCallback((event: CloseEvent) => {
    setState(prev => ({ 
      ...prev, 
      isConnected: false, 
      isConnecting: false 
    }));

    // Clear ping interval
    if (pingIntervalRef.current) {
      clearInterval(pingIntervalRef.current);
      pingIntervalRef.current = null;
    }

    onConnectionChange?.('disconnected', `Connection closed: ${event.reason || 'Unknown reason'}`);

    // Attempt reconnection if not a normal closure and we haven't exceeded max attempts
    if (event.code !== 1000 && state.connectionAttempts < maxReconnectAttempts) {
      setState(prev => ({ 
        ...prev, 
        connectionAttempts: prev.connectionAttempts + 1 
      }));

      reconnectTimeoutRef.current = setTimeout(() => {
        connect();
      }, reconnectInterval);
    }
  }, [onConnectionChange, state.connectionAttempts, maxReconnectAttempts, reconnectInterval]);

  // Handle connection error
  const handleError = useCallback((event: Event) => {
    const errorMessage = 'WebSocket connection error';
    setState(prev => ({ 
      ...prev, 
      isConnected: false, 
      isConnecting: false, 
      error: errorMessage 
    }));
    
    onConnectionChange?.('error', errorMessage);
  }, [onConnectionChange]);

  // Connect to WebSocket
  const connect = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      return; // Already connected
    }

    setState(prev => ({ 
      ...prev, 
      isConnecting: true, 
      error: null 
    }));

    try {
      const ws = new WebSocket(getWebSocketUrl());
      
      ws.onopen = handleOpen;
      ws.onmessage = handleMessage;
      ws.onclose = handleClose;
      ws.onerror = handleError;
      
      wsRef.current = ws;
    } catch (error) {
      setState(prev => ({ 
        ...prev, 
        isConnecting: false, 
        error: 'Failed to create WebSocket connection' 
      }));
      onConnectionChange?.('error', 'Failed to create WebSocket connection');
    }
  }, [getWebSocketUrl, handleOpen, handleMessage, handleClose, handleError]);

  // Disconnect from WebSocket
  const disconnect = useCallback(() => {
    // Clear reconnection timeout
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }

    // Clear ping interval
    if (pingIntervalRef.current) {
      clearInterval(pingIntervalRef.current);
      pingIntervalRef.current = null;
    }

    // Close WebSocket connection
    if (wsRef.current) {
      wsRef.current.close(1000, 'Manual disconnect');
      wsRef.current = null;
    }

    setState(prev => ({ 
      ...prev, 
      isConnected: false, 
      isConnecting: false, 
      connectionAttempts: 0 
    }));
  }, []);

  // Subscribe to specific channels
  const subscribe = useCallback((channels: string[]) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        type: 'subscribe',
        channels
      }));
    }
  }, []);

  // Unsubscribe from specific channels
  const unsubscribe = useCallback((channels: string[]) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        type: 'unsubscribe',
        channels
      }));
    }
  }, []);

  // Send message to server
  const sendMessage = useCallback((message: any) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(message));
    }
  }, []);

  // Auto-connect on mount if enabled
  useEffect(() => {
    if (autoConnect && token) {
      connect();
    }

    // Cleanup on unmount
    return () => {
      disconnect();
    };
  }, [autoConnect, token, connect, disconnect]);

  // Reconnect when token changes
  useEffect(() => {
    if (state.isConnected && token) {
      disconnect();
      setTimeout(() => connect(), 100);
    }
  }, [token]);

  return {
    ...state,
    connect,
    disconnect,
    subscribe,
    unsubscribe,
    sendMessage,
    isReady: state.isConnected && !state.isConnecting
  };
}