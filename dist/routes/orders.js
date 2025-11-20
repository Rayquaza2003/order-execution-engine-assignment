"use strict";
/**
 * Order Routes
 *
 * HTTP and WebSocket endpoints for order execution.
 *
 * POST /api/orders/execute - Submit new order
 * WebSocket upgrade on same endpoint for status updates
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerOrderRoutes = registerOrderRoutes;
const orderService_1 = require("../services/orderService");
const webSocketManager_1 = require("../services/webSocketManager");
const orderSchema_1 = require("../validation/orderSchema");
const orderRepository_1 = require("../repositories/orderRepository");
/**
 * Register order routes
 *
 * @param fastify Fastify instance
 */
async function registerOrderRoutes(fastify) {
    /**
     * POST /api/orders/execute
     * Submit a new order for execution
     *
     * Request body:
     * {
     *   "type": "market",
     *   "tokenIn": "So11111111111111111111111111111111111111112",
     *   "tokenOut": "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
     *   "amountIn": 100,
     *   "slippageTolerance": 0.01
     * }
     *
     * Response:
     * {
     *   "orderId": "uuid",
     *   "status": "pending",
     *   "message": "Order received and queued"
     * }
     */
    fastify.post('/api/orders/execute', async (request, reply) => {
        try {
            // Validate request body
            const orderData = (0, orderSchema_1.validateOrderRequest)(request.body);
            // Create order
            const order = await orderService_1.orderService.createOrder(orderData);
            // Return order ID and initial status
            return reply.status(201).send({
                orderId: order.id,
                status: order.status,
                message: 'Order received and queued. Connect to WebSocket for status updates.',
                websocketUrl: `/api/orders/${order.id}/status`,
            });
        }
        catch (error) {
            // Handle validation errors
            if (error.name === 'ZodError') {
                return reply.status(400).send({
                    error: 'Validation error',
                    details: error.errors,
                });
            }
            // Handle other errors
            console.error('[API] Error creating order:', error);
            return reply.status(500).send({
                error: 'Failed to create order',
                message: error.message,
            });
        }
    });
    /**
     * GET /api/orders
     * Get all orders (with optional limit)
     *
     * Query params:
     * - limit: Number of orders to return (default: 50)
     *
     * Response:
     * [
     *   {
     *     "id": "uuid",
     *     "type": "market",
     *     "status": "confirmed",
     *     ...
     *   },
     *   ...
     * ]
     */
    /**
     * GET /api/orders
     * Get all orders (with optional limit)
     *
     * Query params:
     * - limit: Number of orders to return (default: 50)
     *
     * Response:
     * [
     *   {
     *     "id": "uuid",
     *     "type": "market",
     *     "status": "confirmed",
     *     ...
     *   },
     *   ...
     * ]
     */
    fastify.get('/api/orders', async (request, reply) => {
        try {
            const { limit } = request.query;
            const orderLimit = limit ? parseInt(limit) : 50;
            const orders = await (0, orderRepository_1.getAllOrders)(orderLimit);
            return reply.send(orders);
        }
        catch (error) {
            console.error('[API] Error fetching orders:', error);
            return reply.status(500).send({
                error: 'Failed to fetch orders',
                message: error.message,
            });
        }
    });
    /**
     * GET /api/orders/:orderId
     * Get order details by ID
     *
     * Response:
     * {
     *   "id": "uuid",
     *   "type": "market",
     *   "status": "confirmed",
     *   ...
     * }
     */
    fastify.get('/api/orders/:orderId', async (request, reply) => {
        try {
            const { orderId } = request.params;
            const order = await (0, orderRepository_1.getOrderById)(orderId);
            if (!order) {
                return reply.status(404).send({
                    error: 'Order not found',
                });
            }
            return reply.send(order);
        }
        catch (error) {
            console.error('[API] Error fetching order:', error);
            return reply.status(500).send({
                error: 'Failed to fetch order',
                message: error.message,
            });
        }
    });
    /**
     * WebSocket /api/orders/:orderId/status
     * Real-time status updates for an order
     *
     * Client connects to this endpoint after submitting an order.
     * Receives status updates: pending → routing → building → submitted → confirmed/failed
     */
    fastify.get('/api/orders/:orderId/status', { websocket: true }, (connection, request) => {
        const { orderId } = request.params;
        console.log(`[API] WebSocket connection request for order ${orderId}`);
        // In Fastify WebSocket, connection is the WebSocket itself
        const socket = connection;
        // Register WebSocket connection for order updates
        webSocketManager_1.webSocketManager.registerConnection(orderId, socket);
        // Also register for queue stats (using orderId as clientId for simplicity)
        // This allows order-specific WebSocket to also receive queue stats
        const clientId = `order-${orderId}`;
        webSocketManager_1.webSocketManager.registerQueueStatsSubscriber(clientId, socket);
        // Send initial connection confirmation
        socket.send(JSON.stringify({
            orderId,
            status: 'connected',
            message: 'WebSocket connected. Waiting for status updates...',
        }));
        // Handle incoming messages (if needed)
        socket.on('message', (message) => {
            try {
                const data = JSON.parse(message.toString());
                console.log(`[API] Received WebSocket message from order ${orderId}:`, data);
                // Echo back or handle ping/pong
                if (data.type === 'ping') {
                    socket.send(JSON.stringify({ type: 'pong' }));
                }
            }
            catch (error) {
                console.error(`[API] Error parsing WebSocket message:`, error);
            }
        });
        // Handle connection close
        socket.on('close', () => {
            console.log(`[API] WebSocket connection closed for order ${orderId}`);
            webSocketManager_1.webSocketManager.closeConnection(orderId);
            webSocketManager_1.webSocketManager.unregisterQueueStatsSubscriber(clientId);
        });
    });
    /**
     * WebSocket endpoint for queue stats (general subscription)
     * GET /api/queue/stats/ws
     */
    fastify.get('/api/queue/stats/ws', { websocket: true }, (connection) => {
        console.log(`[API] WebSocket connection request for queue stats`);
        const socket = connection;
        const clientId = `queue-stats-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        // Register for queue stats
        webSocketManager_1.webSocketManager.registerQueueStatsSubscriber(clientId, socket);
        // Send initial connection confirmation
        socket.send(JSON.stringify({
            type: 'connected',
            message: 'Queue stats WebSocket connected. Receiving real-time updates...',
        }));
        // Handle incoming messages
        socket.on('message', (message) => {
            try {
                const data = JSON.parse(message.toString());
                if (data.type === 'ping') {
                    socket.send(JSON.stringify({ type: 'pong' }));
                }
            }
            catch (error) {
                console.error(`[API] Error parsing WebSocket message:`, error);
            }
        });
        // Handle connection close
        socket.on('close', () => {
            console.log(`[API] Queue stats WebSocket connection closed`);
            webSocketManager_1.webSocketManager.unregisterQueueStatsSubscriber(clientId);
        });
    });
}
//# sourceMappingURL=orders.js.map