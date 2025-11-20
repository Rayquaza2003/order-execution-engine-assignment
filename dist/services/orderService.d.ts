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
import { OrderRequest, Order } from '../types/order';
/**
 * Order Service Class
 * Manages order processing workflow
 */
declare class OrderService {
    /**
     * Create and submit a new order
     *
     * @param request Order request from client
     * @returns Created order with ID
     */
    createOrder(request: OrderRequest): Promise<Order>;
    /**
     * Process an order through the complete execution flow
     * This is called by the queue worker
     *
     * @param orderId Order UUID to process
     */
    processOrder(orderId: string): Promise<void>;
    /**
     * Route order to best DEX
     * Fetches quotes from both DEXs and selects the best one
     *
     * @param order Order to route
     * @returns Best quote
     */
    private routeOrder;
    /**
     * Update order status and send WebSocket notification
     *
     * @param orderId Order UUID
     * @param status New status
     * @param message Optional status message
     * @param additionalData Optional additional data to update
     */
    private updateOrderStatus;
    /**
     * Mark order as failed
     * Called when max retry attempts are reached
     *
     * @param orderId Order UUID
     * @param errorMessage Error message
     */
    failOrder(orderId: string, errorMessage: string): Promise<void>;
    /**
     * Get order by ID
     *
     * @param orderId Order UUID
     * @returns Order or null
     */
    getOrder(orderId: string): Promise<Order | null>;
}
export declare const orderService: OrderService;
export {};
//# sourceMappingURL=orderService.d.ts.map