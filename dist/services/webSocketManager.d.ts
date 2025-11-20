/**
 * WebSocket Manager
 *
 * Manages WebSocket connections for real-time order status updates.
 * Each order has a WebSocket connection that receives status updates
 * throughout the order lifecycle.
 * Also manages queue stats broadcasting to all subscribers.
 */
import { StatusUpdate } from '../types/order';
/**
 * WebSocket Manager Class
 * Handles WebSocket connections and message broadcasting
 */
declare class WebSocketManager {
    private queueStatsInterval;
    /**
     * Start broadcasting queue stats to all subscribers
     */
    startQueueStatsBroadcast(): void;
    /**
     * Stop broadcasting queue stats
     */
    stopQueueStatsBroadcast(): void;
    /**
     * Register a WebSocket connection for queue stats (not tied to specific order)
     *
     * @param clientId Unique client identifier
     * @param ws WebSocket connection
     */
    registerQueueStatsSubscriber(clientId: string, ws: WebSocket): void;
    /**
     * Unregister a queue stats subscriber
     *
     * @param clientId Unique client identifier
     */
    unregisterQueueStatsSubscriber(clientId: string): void;
    /**
     * Register a WebSocket connection for an order
     *
     * @param orderId Order UUID
     * @param ws WebSocket connection
     */
    registerConnection(orderId: string, ws: WebSocket): void;
    /**
     * Send status update to order's WebSocket connection
     *
     * @param orderId Order UUID
     * @param update Status update message
     */
    sendStatusUpdate(orderId: string, update: StatusUpdate): Promise<void>;
    /**
     * Close connection for an order
     *
     * @param orderId Order UUID
     */
    closeConnection(orderId: string): void;
    /**
     * Get number of active connections
     *
     * @returns Number of active WebSocket connections
     */
    getActiveConnections(): number;
    /**
     * Close all connections
     */
    closeAllConnections(): void;
}
export declare const webSocketManager: WebSocketManager;
export {};
//# sourceMappingURL=webSocketManager.d.ts.map