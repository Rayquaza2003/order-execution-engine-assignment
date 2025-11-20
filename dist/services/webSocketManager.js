"use strict";
/**
 * WebSocket Manager
 *
 * Manages WebSocket connections for real-time order status updates.
 * Each order has a WebSocket connection that receives status updates
 * throughout the order lifecycle.
 * Also manages queue stats broadcasting to all subscribers.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.webSocketManager = void 0;
const orderQueue_1 = require("../queue/orderQueue");
/**
 * WebSocket connection storage
 * Maps orderId to WebSocket connection
 */
const connections = new Map();
/**
 * Queue stats subscribers
 * Maps clientId to WebSocket connection
 */
const queueStatsSubscribers = new Map();
/**
 * WebSocket Manager Class
 * Handles WebSocket connections and message broadcasting
 */
class WebSocketManager {
    queueStatsInterval = null;
    /**
     * Start broadcasting queue stats to all subscribers
     */
    startQueueStatsBroadcast() {
        if (this.queueStatsInterval) {
            return; // Already started
        }
        // Broadcast queue stats every 500ms
        this.queueStatsInterval = setInterval(async () => {
            try {
                const stats = await (0, orderQueue_1.getQueueStats)();
                const config = {
                    maxConcurrent: parseInt(process.env.MAX_CONCURRENT_ORDERS || '10'),
                    ordersPerMinute: parseInt(process.env.ORDERS_PER_MINUTE || '100'),
                    maxRetries: parseInt(process.env.MAX_RETRY_ATTEMPTS || '3'),
                };
                const queueUpdate = {
                    type: 'queue_stats',
                    queue: {
                        ...stats,
                        config,
                        utilization: {
                            concurrent: `${stats.active}/${config.maxConcurrent}`,
                            rateLimit: `${stats.active + stats.waiting}/${config.ordersPerMinute} per minute`,
                        },
                    },
                };
                // Broadcast to all queue stats subscribers
                const closedSubscribers = [];
                queueStatsSubscribers.forEach((ws, clientId) => {
                    try {
                        if (ws.readyState === WebSocket.OPEN) {
                            ws.send(JSON.stringify(queueUpdate));
                        }
                        else {
                            closedSubscribers.push(clientId);
                        }
                    }
                    catch (error) {
                        closedSubscribers.push(clientId);
                    }
                });
                // Remove closed connections
                closedSubscribers.forEach((clientId) => {
                    queueStatsSubscribers.delete(clientId);
                });
            }
            catch (error) {
                console.error('[WebSocket] Error broadcasting queue stats:', error);
            }
        }, 500); // Every 500ms
        console.log('[WebSocket] Started queue stats broadcast');
    }
    /**
     * Stop broadcasting queue stats
     */
    stopQueueStatsBroadcast() {
        if (this.queueStatsInterval) {
            clearInterval(this.queueStatsInterval);
            this.queueStatsInterval = null;
            console.log('[WebSocket] Stopped queue stats broadcast');
        }
    }
    /**
     * Register a WebSocket connection for queue stats (not tied to specific order)
     *
     * @param clientId Unique client identifier
     * @param ws WebSocket connection
     */
    registerQueueStatsSubscriber(clientId, ws) {
        queueStatsSubscribers.set(clientId, ws);
        console.log(`[WebSocket] Registered queue stats subscriber ${clientId} (total: ${queueStatsSubscribers.size})`);
        // Start broadcasting if not already started
        if (queueStatsSubscribers.size === 1) {
            this.startQueueStatsBroadcast();
        }
    }
    /**
     * Unregister a queue stats subscriber
     *
     * @param clientId Unique client identifier
     */
    unregisterQueueStatsSubscriber(clientId) {
        queueStatsSubscribers.delete(clientId);
        console.log(`[WebSocket] Unregistered queue stats subscriber ${clientId} (total: ${queueStatsSubscribers.size})`);
        // Stop broadcasting if no subscribers
        if (queueStatsSubscribers.size === 0) {
            this.stopQueueStatsBroadcast();
        }
    }
    /**
     * Register a WebSocket connection for an order
     *
     * @param orderId Order UUID
     * @param ws WebSocket connection
     */
    registerConnection(orderId, ws) {
        // Remove existing connection if any
        const existing = connections.get(orderId);
        if (existing && existing.readyState === WebSocket.OPEN) {
            existing.close();
        }
        // Store new connection
        connections.set(orderId, ws);
        // Handle connection close
        ws.onclose = () => {
            connections.delete(orderId);
            console.log(`[WebSocket] Connection closed for order ${orderId}`);
        };
        // Handle errors
        ws.onerror = (error) => {
            console.error(`[WebSocket] Error for order ${orderId}:`, error);
            connections.delete(orderId);
        };
        console.log(`[WebSocket] Connection registered for order ${orderId}`);
    }
    /**
     * Send status update to order's WebSocket connection
     *
     * @param orderId Order UUID
     * @param update Status update message
     */
    async sendStatusUpdate(orderId, update) {
        const ws = connections.get(orderId);
        if (!ws) {
            // Connection not found - this is normal if client disconnected
            console.log(`[WebSocket] No connection found for order ${orderId}`);
            return;
        }
        if (ws.readyState === WebSocket.OPEN) {
            try {
                ws.send(JSON.stringify(update));
                console.log(`[WebSocket] Sent status update for order ${orderId}: ${update.status}`);
            }
            catch (error) {
                console.error(`[WebSocket] Failed to send update for order ${orderId}:`, error);
                connections.delete(orderId);
            }
        }
        else {
            // Connection is closed, remove it
            console.log(`[WebSocket] Connection closed for order ${orderId}, removing`);
            connections.delete(orderId);
        }
    }
    /**
     * Close connection for an order
     *
     * @param orderId Order UUID
     */
    closeConnection(orderId) {
        const ws = connections.get(orderId);
        if (ws) {
            ws.close();
            connections.delete(orderId);
            console.log(`[WebSocket] Connection closed for order ${orderId}`);
        }
    }
    /**
     * Get number of active connections
     *
     * @returns Number of active WebSocket connections
     */
    getActiveConnections() {
        return connections.size;
    }
    /**
     * Close all connections
     */
    closeAllConnections() {
        connections.forEach((ws, orderId) => {
            ws.close();
            console.log(`[WebSocket] Closed connection for order ${orderId}`);
        });
        connections.clear();
    }
}
// Export singleton instance
exports.webSocketManager = new WebSocketManager();
//# sourceMappingURL=webSocketManager.js.map