/**
 * Order Routes Tests
 * 
 * Tests for HTTP endpoints (mocked).
 */

import Fastify from 'fastify';
import { registerOrderRoutes } from '../../routes/orders';

// Mock dependencies
jest.mock('../../services/orderService');
jest.mock('../../repositories/orderRepository');
jest.mock('../../services/webSocketManager', () => ({
  webSocketManager: {
    registerConnection: jest.fn(),
    closeConnection: jest.fn(),
  },
}));

describe('Order Routes', () => {
  let app: any;

  beforeAll(async () => {
    app = Fastify();
    await app.register(require('@fastify/websocket'));
    await registerOrderRoutes(app);
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /api/orders/execute', () => {
    it('should create an order successfully', async () => {
      const { orderService } = require('../../services/orderService');
      orderService.createOrder.mockResolvedValue({
        id: 'test-order-id',
        status: 'pending',
        type: 'market',
      });

      const response = await app.inject({
        method: 'POST',
        url: '/api/orders/execute',
        payload: {
          type: 'market',
          tokenIn: 'So11111111111111111111111111111111111111112',
          tokenOut: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
          amountIn: 100,
          slippageTolerance: 0.01,
        },
      });

      expect(response.statusCode).toBe(201);
      const body = JSON.parse(response.body);
      expect(body).toHaveProperty('orderId');
      expect(body).toHaveProperty('status', 'pending');
    });

    it('should return 400 for invalid request', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/orders/execute',
        payload: {
          type: 'market',
          // Missing required fields
        },
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body).toHaveProperty('error', 'Validation error');
    });
  });

  describe('GET /api/orders/:orderId', () => {
    it('should return order if found', async () => {
      const { getOrderById } = require('../../repositories/orderRepository');
      getOrderById.mockResolvedValue({
        id: 'test-order-id',
        status: 'confirmed',
        type: 'market',
      });

      const response = await app.inject({
        method: 'GET',
        url: '/api/orders/test-order-id',
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.id).toBe('test-order-id');
    });

    it('should return 404 if order not found', async () => {
      const { getOrderById } = require('../../repositories/orderRepository');
      getOrderById.mockResolvedValue(null);

      const response = await app.inject({
        method: 'GET',
        url: '/api/orders/non-existent',
      });

      expect(response.statusCode).toBe(404);
    });
  });
});

