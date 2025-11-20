/**
 * Order Validation Schema Tests
 * 
 * Tests for request validation using Zod schemas.
 */

import { validateOrderRequest } from '../../validation/orderSchema';
import { OrderType } from '../../types/order';

describe('Order Validation Schema', () => {
  describe('validateOrderRequest', () => {
    it('should validate a valid market order request', () => {
      const validRequest = {
        type: OrderType.MARKET,
        tokenIn: 'So11111111111111111111111111111111111111112',
        tokenOut: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
        amountIn: 100,
        slippageTolerance: 0.01,
      };

      const result = validateOrderRequest(validRequest);
      expect(result).toEqual(validRequest);
    });

    it('should validate request without optional fields', () => {
      const validRequest = {
        type: OrderType.MARKET,
        tokenIn: 'tokenIn',
        tokenOut: 'tokenOut',
        amountIn: 100,
      };

      const result = validateOrderRequest(validRequest);
      expect(result).toEqual(validRequest);
    });

    it('should reject request with missing required fields', () => {
      const invalidRequest = {
        type: OrderType.MARKET,
        // Missing tokenIn, tokenOut, amountIn
      };

      expect(() => validateOrderRequest(invalidRequest)).toThrow();
    });

    it('should reject request with invalid amount', () => {
      const invalidRequest = {
        type: OrderType.MARKET,
        tokenIn: 'tokenIn',
        tokenOut: 'tokenOut',
        amountIn: -100, // Negative amount
      };

      expect(() => validateOrderRequest(invalidRequest)).toThrow();
    });

    it('should reject request with invalid slippage tolerance', () => {
      const invalidRequest = {
        type: OrderType.MARKET,
        tokenIn: 'tokenIn',
        tokenOut: 'tokenOut',
        amountIn: 100,
        slippageTolerance: 1.5, // > 100%
      };

      expect(() => validateOrderRequest(invalidRequest)).toThrow();
    });

    it('should accept valid limit price', () => {
      const validRequest = {
        type: OrderType.MARKET,
        tokenIn: 'tokenIn',
        tokenOut: 'tokenOut',
        amountIn: 100,
        limitPrice: 1.5,
      };

      const result = validateOrderRequest(validRequest);
      expect(result.limitPrice).toBe(1.5);
    });
  });
});

