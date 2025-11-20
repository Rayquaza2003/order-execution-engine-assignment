"use strict";
/**
 * Order Repository
 *
 * Handles all database operations for orders.
 * Provides CRUD operations and status updates.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.createOrder = createOrder;
exports.getOrderById = getOrderById;
exports.updateOrderStatus = updateOrderStatus;
exports.getOrdersByStatus = getOrdersByStatus;
exports.getAllOrders = getAllOrders;
const database_1 = require("../config/database");
const order_1 = require("../types/order");
/**
 * Create a new order in the database
 *
 * @param order Order data to insert
 * @returns Created order with generated ID
 */
async function createOrder(order) {
    const result = await (0, database_1.query)(`INSERT INTO orders (
      id, type, token_in, token_out, amount_in, amount_out,
      slippage_tolerance, limit_price, status, selected_dex,
      execution_price, tx_hash, error_message, created_at, updated_at
    ) VALUES (
      gen_random_uuid(), $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, NOW(), NOW()
    ) RETURNING *`, [
        order.type,
        order.tokenIn,
        order.tokenOut,
        order.amountIn,
        order.amountOut || null,
        order.slippageTolerance,
        order.limitPrice || null,
        order.status,
        order.selectedDex || null,
        order.executionPrice || null,
        order.txHash || null,
        order.errorMessage || null,
    ]);
    return mapRowToOrder(result.rows[0]);
}
/**
 * Get order by ID
 *
 * @param orderId Order UUID
 * @returns Order or null if not found
 */
async function getOrderById(orderId) {
    const result = await (0, database_1.query)('SELECT * FROM orders WHERE id = $1', [orderId]);
    if (result.rows.length === 0) {
        return null;
    }
    return mapRowToOrder(result.rows[0]);
}
/**
 * Update order status
 *
 * @param orderId Order UUID
 * @param status New status
 * @param additionalData Optional additional fields to update
 * @returns Updated order
 */
async function updateOrderStatus(orderId, status, additionalData) {
    const updates = ['status = $2', 'updated_at = NOW()'];
    const values = [orderId, status];
    let paramIndex = 3;
    if (additionalData?.selectedDex) {
        updates.push(`selected_dex = $${paramIndex}`);
        values.push(additionalData.selectedDex);
        paramIndex++;
    }
    if (additionalData?.executionPrice !== undefined) {
        updates.push(`execution_price = $${paramIndex}`);
        values.push(additionalData.executionPrice);
        paramIndex++;
    }
    if (additionalData?.amountOut !== undefined) {
        updates.push(`amount_out = $${paramIndex}`);
        values.push(additionalData.amountOut);
        paramIndex++;
    }
    if (additionalData?.txHash) {
        updates.push(`tx_hash = $${paramIndex}`);
        values.push(additionalData.txHash);
        paramIndex++;
    }
    if (additionalData?.errorMessage) {
        updates.push(`error_message = $${paramIndex}`);
        values.push(additionalData.errorMessage);
        paramIndex++;
    }
    if (status === order_1.OrderStatus.CONFIRMED) {
        updates.push('confirmed_at = NOW()');
    }
    const updateQuery = `UPDATE orders SET ${updates.join(', ')} WHERE id = $1 RETURNING *`;
    const result = await (0, database_1.query)(updateQuery, values);
    return mapRowToOrder(result.rows[0]);
}
/**
 * Get orders by status
 *
 * @param status Order status to filter by
 * @param limit Maximum number of orders to return
 * @returns Array of orders
 */
async function getOrdersByStatus(status, limit = 100) {
    const result = await (0, database_1.query)('SELECT * FROM orders WHERE status = $1 ORDER BY created_at DESC LIMIT $2', [status, limit]);
    return result.rows.map(mapRowToOrder);
}
/**
 * Get all orders (for admin/debugging)
 *
 * @param limit Maximum number of orders to return
 * @returns Array of orders
 */
async function getAllOrders(limit = 100) {
    const result = await (0, database_1.query)('SELECT * FROM orders ORDER BY created_at DESC LIMIT $1', [limit]);
    return result.rows.map(mapRowToOrder);
}
/**
 * Map database row to Order object
 * Converts snake_case to camelCase
 *
 * @param row Database row
 * @returns Order object
 */
function mapRowToOrder(row) {
    return {
        id: row.id,
        type: row.type,
        tokenIn: row.token_in,
        tokenOut: row.token_out,
        amountIn: parseFloat(row.amount_in),
        amountOut: row.amount_out ? parseFloat(row.amount_out) : undefined,
        slippageTolerance: parseFloat(row.slippage_tolerance),
        limitPrice: row.limit_price ? parseFloat(row.limit_price) : undefined,
        status: row.status,
        selectedDex: row.selected_dex || undefined,
        executionPrice: row.execution_price ? parseFloat(row.execution_price) : undefined,
        txHash: row.tx_hash || undefined,
        errorMessage: row.error_message || undefined,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        confirmedAt: row.confirmed_at || undefined,
    };
}
//# sourceMappingURL=orderRepository.js.map