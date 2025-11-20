/**
 * Redis Configuration
 *
 * Handles Redis connection for:
 * - BullMQ job queue
 * - Active order tracking
 * - Rate limiting
 */
import Redis from 'ioredis';
export declare const redis: Redis;
/**
 * Get Redis connection for BullMQ
 * BullMQ requires maxRetriesPerRequest to be null
 * Creates a separate Redis instance with BullMQ-compatible options
 *
 * @returns Redis instance compatible with BullMQ
 */
export declare function getBullMQRedisConnection(): Redis;
/**
 * Test Redis connection
 */
export declare function testRedisConnection(): Promise<boolean>;
/**
 * Close Redis connection
 */
export declare function closeRedis(): Promise<void>;
//# sourceMappingURL=redis.d.ts.map