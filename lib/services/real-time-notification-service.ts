// Real-time notification service using WebSocket for live updates

import WebSocket, { WebSocketServer } from 'ws';
import { IncomingMessage } from 'http';
import { verifyToken, getUserById } from '../auth';
import { PickupAlert, Order, RiderRecommendation, User } from '../types/order';

export interface NotificationMessage {
  type: 'pickup_alert' | 'order_status_change' | 'rider_update' | 'connection_status';
  data: any;
  timestamp: Date;
  userId?: number;
  storeId?: number;
}

export interface PickupAlertNotification extends NotificationMessage {
  type: 'pickup_alert';
  data: {
    alert: PickupAlert;
    action: 'new' | 'updated' | 'resolved';
  };
}

export interface OrderStatusNotification extends NotificationMessage {
  type: 'order_status_change';
  data: {
    orderId: number;
    orderNumber: string;
    oldStatus: string;
    newStatus: string;
    assignedRiderId?: number;
    riderName?: string;
  };
}

export interface RiderUpdateNotification extends NotificationMessage {
  type: 'rider_update';
  data: {
    recommendations: RiderRecommendation[];
    pickupLocation: string;
  };
}

export interface ConnectionStatusNotification extends NotificationMessage {
  type: 'connection_status';
  data: {
    status: 'connected' | 'disconnected' | 'error';
    message: string;
  };
}

interface ClientConnection {
  ws: WebSocket;
  userId: number;
  userRole: string;
  storeId?: number;
  subscriptions: Set<string>;
  lastPing: Date;
}

export class RealTimeNotificationService {
  private wss: WebSocketServer | null = null;
  private clients: Map<string, ClientConnection> = new Map();
  private pingInterval: NodeJS.Timeout | null = null;
  private readonly PING_INTERVAL = 30000; // 30 seconds
  private readonly CONNECTION_TIMEOUT = 60000; // 60 seconds

  /**
   * Initialize WebSocket server
   */
  initialize(server: any): void {
    this.wss = new WebSocketServer({ 
      server,
      path: '/api/ws/notifications'
    });

    this.wss.on('connection', this.handleConnection.bind(this));
    this.startPingInterval();

    console.log('Real-time notification service initialized');
  }

  /**
   * Handle new WebSocket connection
   */
  private async handleConnection(ws: WebSocket, request: IncomingMessage): Promise<void> {
    try {
      // Extract token from query parameters or headers
      const url = new URL(request.url!, `http://${request.headers.host}`);
      const token = url.searchParams.get('token') || request.headers.authorization?.replace('Bearer ', '');

      if (!token) {
        ws.close(1008, 'Authentication required');
        return;
      }

      // Verify token and get user
      const decoded = verifyToken(token);
      const user = await getUserById(decoded.id);

      if (!user || !['controller', 'otl', 'admin', 'rider'].includes(user.role)) {
        ws.close(1008, 'Access denied');
        return;
      }

      // Create client connection
      const clientId = `${user.id}-${Date.now()}`;
      const client: ClientConnection = {
        ws,
        userId: user.id,
        userRole: user.role,
        storeId: user.storeId,
        subscriptions: new Set(),
        lastPing: new Date()
      };

      this.clients.set(clientId, client);

      // Set up event handlers
      ws.on('message', (data) => this.handleMessage(clientId, data));
      ws.on('close', () => this.handleDisconnection(clientId));
      ws.on('error', (error) => this.handleError(clientId, error));
      ws.on('pong', () => this.handlePong(clientId));

      // Send connection confirmation
      this.sendToClient(clientId, {
        type: 'connection_status',
        data: {
          status: 'connected',
          message: 'Real-time notifications connected'
        },
        timestamp: new Date()
      });

      // Auto-subscribe based on user role
      this.autoSubscribeUser(clientId, user);

      console.log(`Client ${clientId} connected (User: ${user.fullName}, Role: ${user.role})`);
    } catch (error) {
      console.error('WebSocket connection error:', error);
      ws.close(1011, 'Internal server error');
    }
  }

  /**
   * Handle incoming messages from clients
   */
  private handleMessage(clientId: string, data: any): void {
    try {
      const client = this.clients.get(clientId);
      if (!client) return;

      const message = JSON.parse(data.toString());

      switch (message.type) {
        case 'subscribe':
          this.handleSubscription(clientId, message.channels);
          break;
        case 'unsubscribe':
          this.handleUnsubscription(clientId, message.channels);
          break;
        case 'ping':
          client.lastPing = new Date();
          this.sendToClient(clientId, {
            type: 'connection_status',
            data: { status: 'connected', message: 'pong' },
            timestamp: new Date()
          });
          break;
        default:
          console.warn(`Unknown message type: ${message.type}`);
      }
    } catch (error) {
      console.error(`Error handling message from ${clientId}:`, error);
    }
  }

  /**
   * Handle client disconnection
   */
  private handleDisconnection(clientId: string): void {
    const client = this.clients.get(clientId);
    if (client) {
      console.log(`Client ${clientId} disconnected`);
      this.clients.delete(clientId);
    }
  }

  /**
   * Handle WebSocket errors
   */
  private handleError(clientId: string, error: Error): void {
    console.error(`WebSocket error for client ${clientId}:`, error);
    this.clients.delete(clientId);
  }

  /**
   * Handle pong response
   */
  private handlePong(clientId: string): void {
    const client = this.clients.get(clientId);
    if (client) {
      client.lastPing = new Date();
    }
  }

  /**
   * Auto-subscribe user based on their role
   */
  private autoSubscribeUser(clientId: string, user: User): void {
    const client = this.clients.get(clientId);
    if (!client) return;

    switch (user.role) {
      case 'controller':
        if (user.storeId) {
          client.subscriptions.add(`pickup_alerts:store:${user.storeId}`);
          client.subscriptions.add(`order_status:store:${user.storeId}`);
          client.subscriptions.add(`rider_updates:store:${user.storeId}`);
        }
        break;
      case 'otl':
        // OTL users get notifications for all their stores
        client.subscriptions.add('pickup_alerts:otl');
        client.subscriptions.add('order_status:otl');
        client.subscriptions.add('rider_updates:otl');
        break;
      case 'admin':
        // Admin users get all notifications
        client.subscriptions.add('pickup_alerts:all');
        client.subscriptions.add('order_status:all');
        client.subscriptions.add('rider_updates:all');
        break;
      case 'rider':
        // Riders get notifications for their assigned orders
        client.subscriptions.add(`order_status:rider:${user.id}`);
        break;
    }
  }

  /**
   * Handle subscription requests
   */
  private handleSubscription(clientId: string, channels: string[]): void {
    const client = this.clients.get(clientId);
    if (!client) return;

    for (const channel of channels) {
      if (this.isChannelAllowed(client, channel)) {
        client.subscriptions.add(channel);
      }
    }

    this.sendToClient(clientId, {
      type: 'connection_status',
      data: {
        status: 'connected',
        message: `Subscribed to ${channels.length} channels`
      },
      timestamp: new Date()
    });
  }

  /**
   * Handle unsubscription requests
   */
  private handleUnsubscription(clientId: string, channels: string[]): void {
    const client = this.clients.get(clientId);
    if (!client) return;

    for (const channel of channels) {
      client.subscriptions.delete(channel);
    }

    this.sendToClient(clientId, {
      type: 'connection_status',
      data: {
        status: 'connected',
        message: `Unsubscribed from ${channels.length} channels`
      },
      timestamp: new Date()
    });
  }

  /**
   * Check if user is allowed to subscribe to a channel
   */
  private isChannelAllowed(client: ClientConnection, channel: string): boolean {
    const [type, scope, id] = channel.split(':');

    switch (client.userRole) {
      case 'admin':
        return true; // Admin can subscribe to any channel
      case 'otl':
        return scope === 'otl' || scope === 'all';
      case 'controller':
        return (scope === 'store' && id === client.storeId?.toString()) ||
               (scope === 'otl' && client.storeId);
      case 'rider':
        return scope === 'rider' && id === client.userId.toString();
      default:
        return false;
    }
  }

  /**
   * Send pickup alert notification
   */
  async sendPickupAlert(alert: PickupAlert, action: 'new' | 'updated' | 'resolved' = 'new'): Promise<void> {
    const notification: PickupAlertNotification = {
      type: 'pickup_alert',
      data: { alert, action },
      timestamp: new Date()
    };

    // Send to relevant channels
    const channels = [
      'pickup_alerts:all',
      'pickup_alerts:otl',
      `pickup_alerts:store:${alert.storeId || 'unknown'}`
    ];

    this.broadcastToChannels(channels, notification);
  }

  /**
   * Send order status change notification
   */
  async sendOrderStatusChange(
    orderId: number,
    orderNumber: string,
    oldStatus: string,
    newStatus: string,
    storeId?: number,
    assignedRiderId?: number,
    riderName?: string
  ): Promise<void> {
    const notification: OrderStatusNotification = {
      type: 'order_status_change',
      data: {
        orderId,
        orderNumber,
        oldStatus,
        newStatus,
        assignedRiderId,
        riderName
      },
      timestamp: new Date(),
      storeId
    };

    // Send to relevant channels
    const channels = [
      'order_status:all',
      'order_status:otl'
    ];

    if (storeId) {
      channels.push(`order_status:store:${storeId}`);
    }

    if (assignedRiderId) {
      channels.push(`order_status:rider:${assignedRiderId}`);
    }

    this.broadcastToChannels(channels, notification);
  }

  /**
   * Send rider recommendations update
   */
  async sendRiderUpdate(recommendations: RiderRecommendation[], pickupLocation: string, storeId?: number): Promise<void> {
    const notification: RiderUpdateNotification = {
      type: 'rider_update',
      data: {
        recommendations,
        pickupLocation
      },
      timestamp: new Date(),
      storeId
    };

    // Send to relevant channels
    const channels = [
      'rider_updates:all',
      'rider_updates:otl'
    ];

    if (storeId) {
      channels.push(`rider_updates:store:${storeId}`);
    }

    this.broadcastToChannels(channels, notification);
  }

  /**
   * Broadcast message to specific channels
   */
  private broadcastToChannels(channels: string[], message: NotificationMessage): void {
    for (const [clientId, client] of this.clients) {
      if (client.ws.readyState === WebSocket.OPEN) {
        // Check if client is subscribed to any of the channels
        const hasSubscription = channels.some(channel => 
          client.subscriptions.has(channel) ||
          this.matchesWildcardSubscription(client.subscriptions, channel)
        );

        if (hasSubscription) {
          this.sendToClient(clientId, message);
        }
      }
    }
  }

  /**
   * Check if subscription matches wildcard patterns
   */
  private matchesWildcardSubscription(subscriptions: Set<string>, channel: string): boolean {
    for (const subscription of subscriptions) {
      if (subscription.endsWith(':*') && channel.startsWith(subscription.slice(0, -1))) {
        return true;
      }
    }
    return false;
  }

  /**
   * Send message to specific client
   */
  private sendToClient(clientId: string, message: NotificationMessage): void {
    const client = this.clients.get(clientId);
    if (client && client.ws.readyState === WebSocket.OPEN) {
      try {
        client.ws.send(JSON.stringify(message));
      } catch (error) {
        console.error(`Error sending message to client ${clientId}:`, error);
        this.clients.delete(clientId);
      }
    }
  }

  /**
   * Start ping interval to keep connections alive
   */
  private startPingInterval(): void {
    this.pingInterval = setInterval(() => {
      const now = new Date();
      
      for (const [clientId, client] of this.clients) {
        if (client.ws.readyState === WebSocket.OPEN) {
          const timeSinceLastPing = now.getTime() - client.lastPing.getTime();
          
          if (timeSinceLastPing > this.CONNECTION_TIMEOUT) {
            // Connection timed out
            console.log(`Client ${clientId} timed out`);
            client.ws.close(1000, 'Connection timeout');
            this.clients.delete(clientId);
          } else {
            // Send ping
            client.ws.ping();
          }
        } else {
          // Remove dead connections
          this.clients.delete(clientId);
        }
      }
    }, this.PING_INTERVAL);
  }

  /**
   * Get connected clients count
   */
  getConnectedClientsCount(): number {
    return this.clients.size;
  }

  /**
   * Get clients by role
   */
  getClientsByRole(role: string): ClientConnection[] {
    return Array.from(this.clients.values()).filter(client => client.userRole === role);
  }

  /**
   * Shutdown the service
   */
  shutdown(): void {
    if (this.pingInterval) {
      clearInterval(this.pingInterval);
      this.pingInterval = null;
    }

    for (const [clientId, client] of this.clients) {
      client.ws.close(1001, 'Server shutdown');
    }

    this.clients.clear();

    if (this.wss) {
      this.wss.close();
      this.wss = null;
    }

    console.log('Real-time notification service shutdown');
  }
}

// Export singleton instance
export const realTimeNotificationService = new RealTimeNotificationService();