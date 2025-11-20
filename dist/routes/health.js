"use strict";
/**
 * Health Check Routes
 *
 * Endpoints for monitoring system health and queue status.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerHealthRoutes = registerHealthRoutes;
const orderQueue_1 = require("../queue/orderQueue");
const webSocketManager_1 = require("../services/webSocketManager");
const database_1 = require("../config/database");
const redis_1 = require("../config/redis");
/**
 * Register health check routes
 *
 * @param fastify Fastify instance
 */
async function registerHealthRoutes(fastify) {
    /**
     * GET /health
     * Basic health check
     */
    fastify.get('/health', async (_request, reply) => {
        return reply.send({
            status: 'ok',
            timestamp: new Date().toISOString(),
        });
    });
    /**
     * GET /health/detailed
     * Detailed health check with system status
     */
    fastify.get('/health/detailed', async (_request, reply) => {
        try {
            // Check database
            let dbStatus = 'ok';
            try {
                await (0, database_1.query)('SELECT 1');
            }
            catch (error) {
                dbStatus = 'error';
            }
            // Check Redis
            const redisStatus = (await (0, redis_1.testRedisConnection)()) ? 'ok' : 'error';
            // Get queue stats
            const queueStats = await (0, orderQueue_1.getQueueStats)();
            // Get WebSocket connections
            const wsConnections = webSocketManager_1.webSocketManager.getActiveConnections();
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
        }
        catch (error) {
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
    fastify.get('/api/queue/stats', async (_request, reply) => {
        try {
            const queueStats = await (0, orderQueue_1.getQueueStats)();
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
        }
        catch (error) {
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
    fastify.post('/api/queue/clear', async (_request, reply) => {
        try {
            const jobsRemoved = await (0, orderQueue_1.clearQueue)();
            return reply.send({
                message: 'Queue cleared successfully',
                jobsRemoved,
            });
        }
        catch (error) {
            console.error('[API] Error clearing queue:', error);
            return reply.status(500).send({
                error: 'Failed to clear queue',
                message: error.message,
            });
        }
    });
}
//# sourceMappingURL=health.js.map