"use strict";
/**
 * Order Service
 *
 * Core business logic for order processing.
 * Handles the complete order lifecycle:
 * 1. Order creation
 * 2. DEX routing (quote comparison)
 * 3. Transaction building
 * 4. Execution
 * 5. Status updates via WebSocket
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.orderService = void 0;
const order_1 = require("../types/order");
const orderRepository_1 = require("../repositories/orderRepository");
const mockDexRouter_1 = require("./mockDexRouter");
const webSocketManager_1 = require("./webSocketManager");
const orderQueue_1 = require("../queue/orderQueue");
/**
 * Order Service Class
 * Manages order processing workflow
 */
class OrderService {
    /**
     * Create and submit a new order
     *
     * @param request Order request from client
     * @returns Created order with ID
     */
    async createOrder(request) {
        // Validate order type (only MARKET is supported in this implementation)
        if (request.type !== order_1.OrderType.MARKET) {
            throw new Error(`Order type ${request.type} is not yet supported. Only MARKET orders are available.`);
        }
        // Validate inputs
        if (request.amountIn <= 0) {
            throw new Error('Amount must be greater than 0');
        }
        if (!request.tokenIn || !request.tokenOut) {
            throw new Error('Token addresses are required');
        }
        // Set default slippage tolerance (1%)
        const slippageTolerance = request.slippageTolerance ?? 0.01;
        // Create order in database with PENDING status
        const order = await (0, orderRepository_1.createOrder)({
            type: request.type,
            tokenIn: request.tokenIn,
            tokenOut: request.tokenOut,
            amountIn: request.amountIn,
            slippageTolerance,
            limitPrice: request.limitPrice,
            status: order_1.OrderStatus.PENDING,
        });
        console.log(`[Order Service] Created order ${order.id} (${order.type}, ${order.amountIn} ${order.tokenIn} → ${order.tokenOut})`);
        // Send initial status update via WebSocket
        await webSocketManager_1.webSocketManager.sendStatusUpdate(order.id, {
            orderId: order.id,
            status: order_1.OrderStatus.PENDING,
            message: 'Order received and queued',
        });
        // Add order to processing queue
        await (0, orderQueue_1.addOrderToQueue)(order.id);
        return order;
    }
    /**
     * Process an order through the complete execution flow
     * This is called by the queue worker
     *
     * @param orderId Order UUID to process
     */
    async processOrder(orderId) {
        // Get order from database
        const order = await (0, orderRepository_1.getOrderById)(orderId);
        if (!order) {
            throw new Error(`Order ${orderId} not found`);
        }
        // Step 1: Routing - Compare DEX prices
        await this.updateOrderStatus(orderId, order_1.OrderStatus.ROUTING, 'Comparing DEX prices');
        const selectedQuote = await this.routeOrder(order);
        // Step 2: Building - Create transaction
        await this.updateOrderStatus(orderId, order_1.OrderStatus.BUILDING, 'Creating transaction', {
            selectedDex: selectedQuote.dex,
            executionPrice: selectedQuote.price,
        });
        // Step 3: Submitted - Transaction sent
        await this.updateOrderStatus(orderId, order_1.OrderStatus.SUBMITTED, 'Transaction sent to network');
        // Step 4: Execute swap
        const executionResult = await mockDexRouter_1.mockDexRouter.executeSwap(selectedQuote.dex, {
            ...order,
            selectedDex: selectedQuote.dex,
            executionPrice: selectedQuote.price,
        });
        // Step 5: Handle execution result
        if (executionResult.success && executionResult.txHash) {
            // Success - update to confirmed
            await this.updateOrderStatus(orderId, order_1.OrderStatus.CONFIRMED, 'Transaction confirmed', {
                txHash: executionResult.txHash,
                executionPrice: executionResult.executedPrice,
                amountOut: executionResult.amountOut,
            });
            // Send final status update
            await webSocketManager_1.webSocketManager.sendStatusUpdate(orderId, {
                orderId,
                status: order_1.OrderStatus.CONFIRMED,
                message: 'Transaction confirmed',
                txHash: executionResult.txHash,
                executionPrice: executionResult.executedPrice,
                amountOut: executionResult.amountOut,
                selectedDex: selectedQuote.dex,
            });
        }
        else {
            // Failure - will be handled by retry logic or marked as failed
            throw new Error(executionResult.error || 'Execution failed');
        }
    }
    /**
     * Route order to best DEX
     * Fetches quotes from both DEXs and selects the best one
     *
     * @param order Order to route
     * @returns Best quote
     */
    async routeOrder(order) {
        console.log(`[Order Service] Routing order ${order.id}`);
        try {
            // Fetch quotes from both DEXs concurrently
            const quotes = await mockDexRouter_1.mockDexRouter.getAllQuotes(order.tokenIn, order.tokenOut, order.amountIn);
            // Select best DEX based on output amount
            const bestQuote = mockDexRouter_1.mockDexRouter.selectBestDex(quotes);
            // Send routing status update
            await webSocketManager_1.webSocketManager.sendStatusUpdate(order.id, {
                orderId: order.id,
                status: order_1.OrderStatus.ROUTING,
                message: `Selected ${bestQuote.dex} (best price: ${bestQuote.price.toFixed(4)})`,
                selectedDex: bestQuote.dex,
            });
            return bestQuote;
        }
        catch (error) {
            console.error(`[Order Service] Routing failed for order ${order.id}:`, error);
            throw new Error(`DEX routing failed: ${error.message}`);
        }
    }
    /**
     * Update order status and send WebSocket notification
     *
     * @param orderId Order UUID
     * @param status New status
     * @param message Optional status message
     * @param additionalData Optional additional data to update
     */
    async updateOrderStatus(orderId, status, message, additionalData) {
        // Update in database
        await (0, orderRepository_1.updateOrderStatus)(orderId, status, additionalData);
        // Send WebSocket update
        await webSocketManager_1.webSocketManager.sendStatusUpdate(orderId, {
            orderId,
            status,
            message,
            selectedDex: additionalData?.selectedDex,
            executionPrice: additionalData?.executionPrice,
            amountOut: additionalData?.amountOut,
            txHash: additionalData?.txHash,
        });
    }
    /**
     * Mark order as failed
     * Called when max retry attempts are reached
     *
     * @param orderId Order UUID
     * @param errorMessage Error message
     */
    async failOrder(orderId, errorMessage) {
        console.log(`[Order Service] Marking order ${orderId} as failed: ${errorMessage}`);
        await (0, orderRepository_1.updateOrderStatus)(orderId, order_1.OrderStatus.FAILED, {
            errorMessage,
        });
        // Send failure status update
        await webSocketManager_1.webSocketManager.sendStatusUpdate(orderId, {
            orderId,
            status: order_1.OrderStatus.FAILED,
            error: errorMessage,
        });
    }
    /**
     * Get order by ID
     *
     * @param orderId Order UUID
     * @returns Order or null
     */
    async getOrder(orderId) {
        return await (0, orderRepository_1.getOrderById)(orderId);
    }
}
// Export singleton instance
exports.orderService = new OrderService();
//# sourceMappingURL=orderService.js.map