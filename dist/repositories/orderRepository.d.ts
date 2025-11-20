/**
 * Order Repository
 *
 * Handles all database operations for orders.
 * Provides CRUD operations and status updates.
 */
import { Order, OrderStatus } from '../types/order';
/**
 * Create a new order in the database
 *
 * @param order Order data to insert
 * @returns Created order with generated ID
 */
export declare function createOrder(order: Omit<Order, 'id' | 'createdAt' | 'updatedAt'>): Promise<Order>;
/**
 * Get order by ID
 *
 * @param orderId Order UUID
 * @returns Order or null if not found
 */
export declare function getOrderById(orderId: string): Promise<Order | null>;
/**
 * Update order status
 *
 * @param orderId Order UUID
 * @param status New status
 * @param additionalData Optional additional fields to update
 * @returns Updated order
 */
export declare function updateOrderStatus(orderId: string, status: OrderStatus, additionalData?: {
    selectedDex?: string;
    executionPrice?: number;
    amountOut?: number;
    txHash?: string;
    errorMessage?: string;
}): Promise<Order>;
/**
 * Get orders by status
 *
 * @param status Order status to filter by
 * @param limit Maximum number of orders to return
 * @returns Array of orders
 */
export declare function getOrdersByStatus(status: OrderStatus, limit?: number): Promise<Order[]>;
/**
 * Get all orders (for admin/debugging)
 *
 * @param limit Maximum number of orders to return
 * @returns Array of orders
 */
export declare function getAllOrders(limit?: number): Promise<Order[]>;
//# sourceMappingURL=orderRepository.d.ts.map