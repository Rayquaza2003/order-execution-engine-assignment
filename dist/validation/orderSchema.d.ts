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
export declare const orderRequestSchema: z.ZodObject<{
    type: z.ZodNativeEnum<typeof OrderType>;
    tokenIn: z.ZodString;
    tokenOut: z.ZodString;
    amountIn: z.ZodNumber;
    slippageTolerance: z.ZodOptional<z.ZodNumber>;
    limitPrice: z.ZodOptional<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    type: OrderType;
    tokenIn: string;
    tokenOut: string;
    amountIn: number;
    slippageTolerance?: number | undefined;
    limitPrice?: number | undefined;
}, {
    type: OrderType;
    tokenIn: string;
    tokenOut: string;
    amountIn: number;
    slippageTolerance?: number | undefined;
    limitPrice?: number | undefined;
}>;
/**
 * Validate order request
 *
 * @param data Request data to validate
 * @returns Validated data or throws error
 */
export declare function validateOrderRequest(data: any): {
    type: OrderType;
    tokenIn: string;
    tokenOut: string;
    amountIn: number;
    slippageTolerance?: number | undefined;
    limitPrice?: number | undefined;
};
//# sourceMappingURL=orderSchema.d.ts.map