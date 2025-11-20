"use strict";
/**
 * Redis Configuration
 *
 * Handles Redis connection for:
 * - BullMQ job queue
 * - Active order tracking
 * - Rate limiting
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.redis = void 0;
exports.getBullMQRedisConnection = getBullMQRedisConnection;
exports.testRedisConnection = testRedisConnection;
exports.closeRedis = closeRedis;
const ioredis_1 = __importDefault(require("ioredis"));
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
/**
 * Create Redis client
 * Supports both REDIS_URL format and individual host/port/password
 *
 * Priority:
 * 1. REDIS_URL (if provided) - e.g., redis://default:password@host:port
 * 2. Individual fields (REDIS_HOST, REDIS_PORT, REDIS_PASSWORD)
 * 3. Defaults to localhost
 */
const redisConfig = process.env.REDIS_URL
    ? process.env.REDIS_URL // ioredis supports connection strings directly
    : {
        // Use individual fields
        host: process.env.REDIS_HOST || 'localhost',
        port: parseInt(process.env.REDIS_PORT || '6379'),
        password: process.env.REDIS_PASSWORD || undefined,
    };
// Create Redis client with retry strategy and TLS support
// Note: This instance is for general Redis operations
exports.redis = new ioredis_1.default(redisConfig, {
    retryStrategy: (times) => {
        // Exponential backoff for reconnection
        const delay = Math.min(times * 50, 2000);
        return delay;
    },
    maxRetriesPerRequest: 3,
    // Only enable TLS if explicitly requested via REDIS_TLS=true
    // Redis Labs on custom ports (like 17828) typically doesn't require TLS
    // TLS is usually only needed on port 6380 for Redis Labs
    tls: process.env.REDIS_TLS === 'true' ? {} : undefined,
    connectTimeout: 20000, // 20 seconds for cloud connections
});
/**
 * Get Redis connection for BullMQ
 * BullMQ requires maxRetriesPerRequest to be null
 * Creates a separate Redis instance with BullMQ-compatible options
 *
 * @returns Redis instance compatible with BullMQ
 */
function getBullMQRedisConnection() {
    // BullMQ requires maxRetriesPerRequest to be null
    const bullMQOptions = {
        maxRetriesPerRequest: null, // Required by BullMQ
        retryStrategy: (times) => {
            const delay = Math.min(times * 50, 2000);
            return delay;
        },
        // Only enable TLS if explicitly requested
        // Redis Labs on custom ports (non-6380) typically doesn't need TLS
        tls: process.env.REDIS_TLS === 'true' ? {} : undefined,
        connectTimeout: 20000, // 20 seconds for cloud connections
    };
    // If REDIS_URL is provided, use it directly (ioredis supports connection strings)
    if (process.env.REDIS_URL) {
        return new ioredis_1.default(process.env.REDIS_URL, bullMQOptions);
    }
    // Otherwise, merge individual fields with BullMQ options
    return new ioredis_1.default({
        host: process.env.REDIS_HOST || 'localhost',
        port: parseInt(process.env.REDIS_PORT || '6379'),
        password: process.env.REDIS_PASSWORD || undefined,
        ...bullMQOptions,
    });
}
// Handle connection events
exports.redis.on('connect', () => {
    console.log('[Redis] Connected to Redis server');
});
exports.redis.on('error', (error) => {
    console.error('[Redis] Connection error:', error);
});
exports.redis.on('close', () => {
    console.log('[Redis] Connection closed');
});
/**
 * Test Redis connection
 */
async function testRedisConnection() {
    try {
        await exports.redis.ping();
        console.log('[Redis] Connection test successful');
        return true;
    }
    catch (error) {
        console.error('[Redis] Connection test failed:', error);
        return false;
    }
}
/**
 * Close Redis connection
 */
async function closeRedis() {
    await exports.redis.quit();
    console.log('[Redis] Connection closed');
}
//# sourceMappingURL=redis.js.map