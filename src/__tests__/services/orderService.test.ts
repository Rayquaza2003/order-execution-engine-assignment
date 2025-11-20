/**
 * Order Service Tests
 * 
 * Tests for order creation, processing, and status updates.
 */

import { orderService } from '../../services/orderService';
import { OrderType, OrderStatus } from '../../types/order';
import { createOrder, getOrderById } from '../../repositories/orderRepository';
import { mockDexRouter } from '../../services/mockDexRouter';

// Mock dependencies
jest.mock('../../repositories/orderRepository');
jest.mock('../../services/mockDexRouter');
jest.mock('../../services/webSocketManager', () => ({
  webSocketManager: {
    sendStatusUpdate: jest.fn().mockResolvedValue(undefined),
    registerConnection: jest.fn(),
    closeConnection: jest.fn(),
  },
}));
jest.mock('../../queue/orderQueue', () => ({
  addOrderToQueue: jest.fn().mockResolvedValue({ id: 'job-id' }),
}));

describe('OrderService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createOrder', () => {
    it('should create a market order successfully', async () => {
      const mockOrder = {
        id: 'test-order-id',
        type: OrderType.MARKET,
        tokenIn: 'So11111111111111111111111111111111111111112',
        tokenOut: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
        amountIn: 100,
        slippageTolerance: 0.01,
        status: OrderStatus.PENDING,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      (createOrder as jest.Mock).mockResolvedValue(mockOrder);

      const request = {
        type: OrderType.MARKET,
        tokenIn: 'So11111111111111111111111111111111111111112',
        tokenOut: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
        amountIn: 100,
        slippageTolerance: 0.01,
      };

      const order = await orderService.createOrder(request);

      expect(order).toEqual(mockOrder);
      expect(createOrder).toHaveBeenCalledWith(
        expect.objectContaining({
          type: OrderType.MARKET,
          status: OrderStatus.PENDING,
        })
      );
    });

    it('should reject non-market orders', async () => {
      const request = {
        type: OrderType.LIMIT,
        tokenIn: 'tokenIn',
        tokenOut: 'tokenOut',
        amountIn: 100,
      };

      await expect(orderService.createOrder(request)).rejects.toThrow(
        'Order type limit is not yet supported'
      );
    });

    it('should validate amount is greater than 0', async () => {
      const request = {
        type: OrderType.MARKET,
        tokenIn: 'tokenIn',
        tokenOut: 'tokenOut',
        amountIn: -100,
      };

      await expect(orderService.createOrder(request)).rejects.toThrow('Amount must be greater than 0');
    });

    it('should use default slippage tolerance if not provided', async () => {
      const mockOrder = {
        id: 'test-order-id',
        type: OrderType.MARKET,
        tokenIn: 'tokenIn',
        tokenOut: 'tokenOut',
        amountIn: 100,
        slippageTolerance: 0.01, // Default
        status: OrderStatus.PENDING,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      (createOrder as jest.Mock).mockResolvedValue(mockOrder);

      const request = {
        type: OrderType.MARKET,
        tokenIn: 'tokenIn',
        tokenOut: 'tokenOut',
        amountIn: 100,
        // No slippageTolerance provided
      };

      await orderService.createOrder(request);

      expect(createOrder).toHaveBeenCalledWith(
        expect.objectContaining({
          slippageTolerance: 0.01, // Default value
        })
      );
    });
  });

  describe('processOrder', () => {
    it('should process order through complete lifecycle', async () => {
      const mockOrder = {
        id: 'test-order-id',
        type: OrderType.MARKET,
        tokenIn: 'tokenIn',
        tokenOut: 'tokenOut',
        amountIn: 100,
        slippageTolerance: 0.01,
        status: OrderStatus.PENDING,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      (getOrderById as jest.Mock).mockResolvedValue(mockOrder);
      (mockDexRouter.getAllQuotes as jest.Mock).mockResolvedValue([
        { dex: 'raydium', price: 1.0, amountOut: 99.7, fee: 0.003 },
        { dex: 'meteora', price: 1.01, amountOut: 100.8, fee: 0.002 },
      ]);
      (mockDexRouter.selectBestDex as jest.Mock).mockReturnValue({
        dex: 'meteora',
        price: 1.01,
        amountOut: 100.8,
        fee: 0.002,
      });
      (mockDexRouter.executeSwap as jest.Mock).mockResolvedValue({
        success: true,
        txHash: 'mock-tx-hash-12345678901234567890123456789012345678901234567890123456789012345678901234567890',
        executedPrice: 1.01,
        amountOut: 100.8,
      });

      // Mock updateOrderStatus
      const { updateOrderStatus } = require('../../repositories/orderRepository');
      updateOrderStatus.mockResolvedValue(mockOrder);

      await orderService.processOrder('test-order-id');

      expect(mockDexRouter.getAllQuotes).toHaveBeenCalled();
      expect(mockDexRouter.selectBestDex).toHaveBeenCalled();
      expect(mockDexRouter.executeSwap).toHaveBeenCalled();
    }, 10000);

    it('should throw error if order not found', async () => {
      (getOrderById as jest.Mock).mockResolvedValue(null);

      await expect(orderService.processOrder('non-existent-id')).rejects.toThrow('Order not found');
    });
  });
});

