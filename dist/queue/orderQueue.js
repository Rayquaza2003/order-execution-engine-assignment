"use strict";
/**
 * Order Queue System
 *
 * Manages order processing using BullMQ and Redis.
 * Handles concurrent order execution with rate limiting and retry logic.
 *
 * Configuration:
 * - Max 10 concurrent orders
 * - Process 100 orders per minute
 * - Exponential backoff retry (max 3 attempts)
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.orderWorker = exports.orderQueue = void 0;
exports.addOrderToQueue = addOrderToQueue;
exports.getQueueStats = getQueueStats;
exports.clearQueue = clearQueue;
exports.closeQueue = closeQueue;
const bullmq_1 = require("bullmq");
const redis_1 = require("../config/redis");
const orderService_1 = require("../services/orderService");
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
// Queue configuration
const MAX_CONCURRENT_ORDERS = parseInt(process.env.MAX_CONCURRENT_ORDERS || '10');
const ORDERS_PER_MINUTE = parseInt(process.env.ORDERS_PER_MINUTE || '100');
const MAX_RETRY_ATTEMPTS = parseInt(process.env.MAX_RETRY_ATTEMPTS || '3');
// Get Redis connection config for BullMQ (with maxRetriesPerRequest: null)
const bullMQConnection = (0, redis_1.getBullMQRedisConnection)();
/**
 * Order processing queue
 * Jobs are added when orders are submitted
 */
exports.orderQueue = new bullmq_1.Queue('order-execution', {
    connection: bullMQConnection,
    defaultJobOptions: {
        attempts: MAX_RETRY_ATTEMPTS,
        backoff: {
            type: 'exponential',
            delay: 2000, // Start with 2 seconds, then 4s, 8s...
        },
        removeOnComplete: {
            age: 3600, // Keep completed jobs for 1 hour
            count: 1000, // Keep last 1000 jobs
        },
        removeOnFail: {
            age: 86400, // Keep failed jobs for 24 hours
        },
    },
});
/**
 * Order processing worker
 * Processes orders from the queue with concurrency control
 */
exports.orderWorker = new bullmq_1.Worker('order-execution', async (job) => {
    const { orderId } = job.data;
    console.log(`[Queue] Processing order ${orderId} (attempt ${job.attemptsMade + 1}/${MAX_RETRY_ATTEMPTS})`);
    try {
        // Process the order through the order service
        await orderService_1.orderService.processOrder(orderId);
        console.log(`[Queue] Order ${orderId} processed successfully`);
    }
    catch (error) {
        console.error(`[Queue] Error processing order ${orderId}:`, error.message);
        // If this is the last attempt, mark order as failed
        if (job.attemptsMade >= MAX_RETRY_ATTEMPTS - 1) {
            await orderService_1.orderService.failOrder(orderId, error.message || 'Max retry attempts reached');
        }
        // Re-throw to trigger retry mechanism
        throw error;
    }
}, {
    connection: bullMQConnection,
    concurrency: MAX_CONCURRENT_ORDERS, // Process up to 10 orders concurrently
    limiter: {
        max: ORDERS_PER_MINUTE, // Max 100 jobs
        duration: 60000, // Per minute
    },
});
// Worker event handlers
exports.orderWorker.on('completed', (job) => {
    console.log(`[Queue] Job ${job.id} completed`);
});
exports.orderWorker.on('failed', (job, err) => {
    console.error(`[Queue] Job ${job?.id} failed:`, err.message);
});
exports.orderWorker.on('error', (err) => {
    console.error('[Queue] Worker error:', err);
});
/**
 * Add order to processing queue
 *
 * @param orderId Order UUID to process
 * @returns Job instance
 */
async function addOrderToQueue(orderId) {
    const job = await exports.orderQueue.add('execute-order', { orderId }, {
        jobId: orderId, // Use orderId as jobId to prevent duplicates
    });
    console.log(`[Queue] Order ${orderId} added to queue (job ${job.id})`);
    return job;
}
/**
 * Get queue statistics
 *
 * @returns Queue stats (waiting, active, completed, failed)
 */
async function getQueueStats() {
    const [waiting, active, completed, failed] = await Promise.all([
        exports.orderQueue.getWaitingCount(),
        exports.orderQueue.getActiveCount(),
        exports.orderQueue.getCompletedCount(),
        exports.orderQueue.getFailedCount(),
    ]);
    return {
        waiting,
        active,
        completed,
        failed,
        total: waiting + active + completed + failed,
    };
}
/**
 * Clear all jobs from the queue
 * Removes waiting, active, completed, and failed jobs
 *
 * @returns Number of jobs removed
 */
async function clearQueue() {
    try {
        // Get counts before clearing
        const [waiting, active, completed, failed] = await Promise.all([
            exports.orderQueue.getWaitingCount(),
            exports.orderQueue.getActiveCount(),
            exports.orderQueue.getCompletedCount(),
            exports.orderQueue.getFailedCount(),
        ]);
        const totalBefore = waiting + active + completed + failed;
        // Clear all job types
        await exports.orderQueue.obliterate({ force: true });
        console.log(`[Queue] Cleared ${totalBefore} jobs from queue`);
        return totalBefore;
    }
    catch (error) {
        console.error('[Queue] Error clearing queue:', error);
        throw error;
    }
}
/**
 * Clean up queue connections
 */
async function closeQueue() {
    await exports.orderWorker.close();
    await exports.orderQueue.close();
    console.log('[Queue] Queue connections closed');
}
//# sourceMappingURL=orderQueue.js.map