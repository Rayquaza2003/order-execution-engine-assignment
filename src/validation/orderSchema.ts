/**
 * Order Validation Schemas
 * 
 * Uses Zod for request validation.
 * Ensures all incoming order requests are properly formatted.
 */

import { z } from 'zod';
import { OrderType } from '../types/order';

/**
 * Order request validation schema
 */
export const orderRequestSchema = z.object({
  type: z.nativeEnum(OrderType),
  tokenIn: z.string().min(1, 'Token input address is required'),
  tokenOut: z.string().min(1, 'Token output address is required'),
  amountIn: z.number().positive('Amount must be greater than 0'),
  slippageTolerance: z.number().min(0).max(1).optional(), // 0-100% slippage
  limitPrice: z.number().positive().optional(), // For limit orders
});

/**
 * Validate order request
 * 
 * @param data Request data to validate
 * @returns Validated data or throws error
 */
export function validateOrderRequest(data: any) {
  return orderRequestSchema.parse(data);
}

