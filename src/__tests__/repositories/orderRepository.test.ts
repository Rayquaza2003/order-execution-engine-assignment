/**
 * Order Repository Tests
 * 
 * Tests for database operations (mocked).
 */

import { createOrder, getOrderById, updateOrderStatus } from '../../repositories/orderRepository';
import { OrderStatus, OrderType } from '../../types/order';

// Mock the database
jest.mock('../../config/database', () => ({
  query: jest.fn(),
}));

describe('Order Repository', () => {
  const { query } = require('../../config/database');

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createOrder', () => {
    it('should create an order in the database', async () => {
      const mockOrder = {
        id: 'test-id',
        type: 'market',
        token_in: 'tokenIn',
        token_out: 'tokenOut',
        amount_in: '100',
        amount_out: null,
        slippage_tolerance: '0.01',
        limit_price: null,
        status: 'pending',
        selected_dex: null,
        execution_price: null,
        tx_hash: null,
        error_message: null,
        created_at: new Date(),
        updated_at: new Date(),
        confirmed_at: null,
      };

      query.mockResolvedValue({ rows: [mockOrder] });

      const orderData = {
        type: OrderType.MARKET,
        tokenIn: 'tokenIn',
        tokenOut: 'tokenOut',
        amountIn: 100,
        slippageTolerance: 0.01,
        status: OrderStatus.PENDING,
      };

      const order = await createOrder(orderData as any);

      expect(query).toHaveBeenCalled();
      expect(order).toHaveProperty('id');
      expect(order.type).toBe(OrderType.MARKET);
    });
  });

  describe('getOrderById', () => {
    it('should return order if found', async () => {
      const mockOrder = {
        id: 'test-id',
        type: 'market',
        token_in: 'tokenIn',
        token_out: 'tokenOut',
        amount_in: '100',
        status: 'pending',
        created_at: new Date(),
        updated_at: new Date(),
      };

      query.mockResolvedValue({ rows: [mockOrder] });

      const order = await getOrderById('test-id');

      expect(order).toBeDefined();
      expect(order?.id).toBe('test-id');
    });

    it('should return null if order not found', async () => {
      query.mockResolvedValue({ rows: [] });

      const order = await getOrderById('non-existent');

      expect(order).toBeNull();
    });
  });

  describe('updateOrderStatus', () => {
    it('should update order status', async () => {
      const mockOrder = {
        id: 'test-id',
        status: 'routing',
        updated_at: new Date(),
      };

      query.mockResolvedValue({ rows: [mockOrder] });

      const order = await updateOrderStatus('test-id', OrderStatus.ROUTING);

      expect(query).toHaveBeenCalled();
      expect(order.status).toBe(OrderStatus.ROUTING);
    });

    it('should update order with additional data', async () => {
      const mockOrder = {
        id: 'test-id',
        status: 'confirmed',
        selected_dex: 'meteora',
        execution_price: '1.01',
        tx_hash: 'mock-hash',
        updated_at: new Date(),
        confirmed_at: new Date(),
      };

      query.mockResolvedValue({ rows: [mockOrder] });

      const order = await updateOrderStatus('test-id', OrderStatus.CONFIRMED, {
        selectedDex: 'meteora',
        executionPrice: 1.01,
        txHash: 'mock-hash',
      });

      expect(query).toHaveBeenCalled();
      expect(order.status).toBe(OrderStatus.CONFIRMED);
    });
  });
});

