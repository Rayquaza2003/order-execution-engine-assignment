"use strict";
/**
 * Order Validation Schemas
 *
 * Uses Zod for request validation.
 * Ensures all incoming order requests are properly formatted.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.orderRequestSchema = void 0;
exports.validateOrderRequest = validateOrderRequest;
const zod_1 = require("zod");
const order_1 = require("../types/order");
/**
 * Order request validation schema
 */
exports.orderRequestSchema = zod_1.z.object({
    type: zod_1.z.nativeEnum(order_1.OrderType),
    tokenIn: zod_1.z.string().min(1, 'Token input address is required'),
    tokenOut: zod_1.z.string().min(1, 'Token output address is required'),
    amountIn: zod_1.z.number().positive('Amount must be greater than 0'),
    slippageTolerance: zod_1.z.number().min(0).max(1).optional(), // 0-100% slippage
    limitPrice: zod_1.z.number().positive().optional(), // For limit orders
});
/**
 * Validate order request
 *
 * @param data Request data to validate
 * @returns Validated data or throws error
 */
function validateOrderRequest(data) {
    return exports.orderRequestSchema.parse(data);
}
//# sourceMappingURL=orderSchema.js.map