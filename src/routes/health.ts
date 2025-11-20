/**
 * Health Check Routes
 *
 * Endpoints for monitoring system health and queue status.
 */

import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { getQueueStats, clearQueue } from '../queue/orderQueue';
import { webSocketManager } from '../services/webSocketManager';
import { query } from '../config/database';
import { testRedisConnection } from '../config/redis';

/**
 * Register health check routes
 *
 * @param fastify Fastify instance
 */
export async function registerHealthRoutes(fastify: FastifyInstance) {
  /**
   * GET /health
   * Basic health check
   */
  fastify.get('/health', async (_request: FastifyRequest, reply: FastifyReply) => {
    return reply.send({
      status: 'ok',
      timestamp: new Date().toISOString(),
    });
  });

  /**
   * GET /health/detailed
   * Detailed health check with system status
   */
  fastify.get('/health/detailed', async (_request: FastifyRequest, reply: FastifyReply) => {
    try {
      // Check database
      let dbStatus = 'ok';
      try {
        await query('SELECT 1');
      } catch (error) {
        dbStatus = 'error';
      }

      // Check Redis
      const redisStatus = (await testRedisConnection()) ? 'ok' : 'error';

      // Get queue stats
      const queueStats = await getQueueStats();

      // Get WebSocket connections
      const wsConnections = webSocketManager.getActiveConnections();

      return reply.send({
        status: dbStatus === 'ok' && redisStatus === 'ok' ? 'ok' : 'degraded',
        timestamp: new Date().toISOString(),
        services: {
          database: dbStatus,
          redis: redisStatus,
        },
        queue: queueStats,
        websockets: {
          activeConnections: wsConnections,
        },
      });
    } catch (error: any) {
      return reply.status(500).send({
        status: 'error',
        error: error.message,
      });
    }
  });

  /**
   * GET /api/queue/stats
   * Get detailed queue statistics for monitoring
   */
  fastify.get('/api/queue/stats', async (_request: FastifyRequest, reply: FastifyReply) => {
    try {
      const queueStats = await getQueueStats();

      // Get configuration
      const config = {
        maxConcurrent: parseInt(process.env.MAX_CONCURRENT_ORDERS || '10'),
        ordersPerMinute: parseInt(process.env.ORDERS_PER_MINUTE || '100'),
        maxRetries: parseInt(process.env.MAX_RETRY_ATTEMPTS || '3'),
      };

      return reply.send({
        ...queueStats,
        config,
        utilization: {
          concurrent: `${queueStats.active}/${config.maxConcurrent}`,
          rateLimit: `${queueStats.active + queueStats.waiting}/${config.ordersPerMinute} per minute`,
        },
      });
    } catch (error: any) {
      return reply.status(500).send({
        error: 'Failed to get queue stats',
        message: error.message,
      });
    }
  });

  /**
   * POST /api/queue/clear
   * Clear all jobs from the queue (waiting, active, completed, failed)
   *
   * Response:
   * {
   *   "message": "Queue cleared",
   *   "jobsRemoved": 42
   * }
   */
  fastify.post('/api/queue/clear', async (_request: FastifyRequest, reply: FastifyReply) => {
    try {
      const jobsRemoved = await clearQueue();

      return reply.send({
        message: 'Queue cleared successfully',
        jobsRemoved,
      });
    } catch (error: any) {
      console.error('[API] Error clearing queue:', error);
      return reply.status(500).send({
        error: 'Failed to clear queue',
        message: error.message,
      });
    }
  });
}
