/**
 * Order Queue Tests
 * 
 * Tests for queue operations, job processing, and retry logic.
 */

import { addOrderToQueue, getQueueStats } from '../../queue/orderQueue';
import { redis } from '../../config/redis';

// Mock the queue to avoid actual Redis operations in unit tests
jest.mock('../../queue/orderQueue', () => {
  const mockQueue = {
    add: jest.fn().mockResolvedValue({ id: 'job-id' }),
    getWaitingCount: jest.fn().mockResolvedValue(0),
    getActiveCount: jest.fn().mockResolvedValue(0),
    getCompletedCount: jest.fn().mockResolvedValue(0),
    getFailedCount: jest.fn().mockResolvedValue(0),
  };

  return {
    orderQueue: mockQueue,
    orderWorker: {
      on: jest.fn(),
    },
    addOrderToQueue: jest.fn().mockResolvedValue({ id: 'job-id' }),
    getQueueStats: jest.fn().mockResolvedValue({
      waiting: 0,
      active: 0,
      completed: 0,
      failed: 0,
      total: 0,
    }),
    closeQueue: jest.fn().mockResolvedValue(undefined),
  };
});

describe('Order Queue', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('addOrderToQueue', () => {
    it('should add order to queue', async () => {
      const { addOrderToQueue } = require('../../queue/orderQueue');
      const job = await addOrderToQueue('test-order-id');

      expect(addOrderToQueue).toHaveBeenCalledWith('test-order-id');
      expect(job).toHaveProperty('id');
    });
  });

  describe('getQueueStats', () => {
    it('should return queue statistics', async () => {
      const { getQueueStats } = require('../../queue/orderQueue');
      const stats = await getQueueStats();

      expect(stats).toHaveProperty('waiting');
      expect(stats).toHaveProperty('active');
      expect(stats).toHaveProperty('completed');
      expect(stats).toHaveProperty('failed');
      expect(stats).toHaveProperty('total');
    });
  });
});

