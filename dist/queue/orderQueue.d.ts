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
import { Queue, Worker, Job } from 'bullmq';
/**
 * Order processing queue
 * Jobs are added when orders are submitted
 */
export declare const orderQueue: Queue<any, any, string, any, any, string>;
/**
 * Order processing worker
 * Processes orders from the queue with concurrency control
 */
export declare const orderWorker: Worker<{
    orderId: string;
}, any, string>;
/**
 * Add order to processing queue
 *
 * @param orderId Order UUID to process
 * @returns Job instance
 */
export declare function addOrderToQueue(orderId: string): Promise<Job>;
/**
 * Get queue statistics
 *
 * @returns Queue stats (waiting, active, completed, failed)
 */
export declare function getQueueStats(): Promise<{
    waiting: number;
    active: number;
    completed: number;
    failed: number;
    total: number;
}>;
/**
 * Clear all jobs from the queue
 * Removes waiting, active, completed, and failed jobs
 *
 * @returns Number of jobs removed
 */
export declare function clearQueue(): Promise<number>;
/**
 * Clean up queue connections
 */
export declare function closeQueue(): Promise<void>;
//# sourceMappingURL=orderQueue.d.ts.map