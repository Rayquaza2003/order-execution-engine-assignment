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


import { OrderRequest, Order, OrderStatus, OrderType, DexQuote } from '../types/order';
import { createOrder, getOrderById, updateOrderStatus } from '../repositories/orderRepository';
import { mockDexRouter } from './mockDexRouter';
import { webSocketManager } from './webSocketManager';
import { addOrderToQueue } from '../queue/orderQueue';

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
  async createOrder(request: OrderRequest): Promise<Order> {
    // Validate order type (only MARKET is supported in this implementation)
    if (request.type !== OrderType.MARKET) {
      throw new Error(
        `Order type ${request.type} is not yet supported. Only MARKET orders are available.`
      );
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
    const order = await createOrder({
      type: request.type,
      tokenIn: request.tokenIn,
      tokenOut: request.tokenOut,
      amountIn: request.amountIn,
      slippageTolerance,
      limitPrice: request.limitPrice,
      status: OrderStatus.PENDING,
    });

    console.log(
      `[Order Service] Created order ${order.id} (${order.type}, ${order.amountIn} ${order.tokenIn} → ${order.tokenOut})`
    );

    // Send initial status update via WebSocket
    await webSocketManager.sendStatusUpdate(order.id, {
      orderId: order.id,
      status: OrderStatus.PENDING,
      message: 'Order received and queued',
    });

    // Add order to processing queue
    await addOrderToQueue(order.id);

    return order;
  }

  /**
   * Process an order through the complete execution flow
   * This is called by the queue worker
   *
   * @param orderId Order UUID to process
   */
  async processOrder(orderId: string): Promise<void> {
    // Get order from database
    const order = await getOrderById(orderId);
    if (!order) {
      throw new Error(`Order ${orderId} not found`);
    }

    // Step 1: Routing - Compare DEX prices
    await this.updateOrderStatus(orderId, OrderStatus.ROUTING, 'Comparing DEX prices');
    const selectedQuote = await this.routeOrder(order);

    // Step 2: Building - Create transaction
    await this.updateOrderStatus(orderId, OrderStatus.BUILDING, 'Creating transaction', {
      selectedDex: selectedQuote.dex,
      executionPrice: selectedQuote.price,
    });

    // Step 3: Submitted - Transaction sent
    await this.updateOrderStatus(orderId, OrderStatus.SUBMITTED, 'Transaction sent to network');

    // Step 4: Execute swap
    const executionResult = await mockDexRouter.executeSwap(selectedQuote.dex, {
      ...order,
      selectedDex: selectedQuote.dex,
      executionPrice: selectedQuote.price,
    });

    // Step 5: Handle execution result
    if (executionResult.success && executionResult.txHash) {
      // Success - update to confirmed
      await this.updateOrderStatus(orderId, OrderStatus.CONFIRMED, 'Transaction confirmed', {
        txHash: executionResult.txHash,
        executionPrice: executionResult.executedPrice,
        amountOut: executionResult.amountOut,
      });

      // Send final status update
      await webSocketManager.sendStatusUpdate(orderId, {
        orderId,
        status: OrderStatus.CONFIRMED,
        message: 'Transaction confirmed',
        txHash: executionResult.txHash,
        executionPrice: executionResult.executedPrice,
        amountOut: executionResult.amountOut,
        selectedDex: selectedQuote.dex,
      });
    } else {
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
  private async routeOrder(order: Order): Promise<DexQuote> {
    console.log(`[Order Service] Routing order ${order.id}`);

    try {
      // Fetch quotes from both DEXs concurrently
      const quotes = await mockDexRouter.getAllQuotes(
        order.tokenIn,
        order.tokenOut,
        order.amountIn
      );

      // Select best DEX based on output amount
      const bestQuote = mockDexRouter.selectBestDex(quotes);

      // Send routing status update
      await webSocketManager.sendStatusUpdate(order.id, {
        orderId: order.id,
        status: OrderStatus.ROUTING,
        message: `Selected ${bestQuote.dex} (best price: ${bestQuote.price.toFixed(4)})`,
        selectedDex: bestQuote.dex,
      });

      return bestQuote;
    } catch (error: any) {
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
  private async updateOrderStatus(
    orderId: string,
    status: OrderStatus,
    message?: string,
    additionalData?: {
      selectedDex?: string;
      executionPrice?: number;
      amountOut?: number;
      txHash?: string;
    }
  ): Promise<void> {
    // Update in database
    await updateOrderStatus(orderId, status, additionalData);

    // Send WebSocket update
    await webSocketManager.sendStatusUpdate(orderId, {
      orderId,
      status,
      message,
      selectedDex: additionalData?.selectedDex as any,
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
  async failOrder(orderId: string, errorMessage: string): Promise<void> {
    console.log(`[Order Service] Marking order ${orderId} as failed: ${errorMessage}`);

    await updateOrderStatus(orderId, OrderStatus.FAILED, {
      errorMessage,
    });

    // Send failure status update
    await webSocketManager.sendStatusUpdate(orderId, {
      orderId,
      status: OrderStatus.FAILED,
      error: errorMessage,
    });
  }

  /**
   * Get order by ID
   *
   * @param orderId Order UUID
   * @returns Order or null
   */
  async getOrder(orderId: string): Promise<Order | null> {
    return await getOrderById(orderId);
  }
}

// Export singleton instance
export const orderService = new OrderService();
