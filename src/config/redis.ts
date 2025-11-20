/**
 * Redis Configuration
 *
 * Handles Redis connection for:
 * - BullMQ job queue
 * - Active order tracking
 * - Rate limiting
 */

import Redis from 'ioredis';
import dotenv from 'dotenv';

dotenv.config();

/**
 * Create Redis client
 * Supports both REDIS_URL format and individual host/port/password
 *
 * Priority:
 * 1. REDIS_URL (if provided) - e.g., redis://default:password@host:port
 * 2. Individual fields (REDIS_HOST, REDIS_PORT, REDIS_PASSWORD)
 * 3. Defaults to localhost
 */
const redisConfig: any = process.env.REDIS_URL
  ? process.env.REDIS_URL // ioredis supports connection strings directly
  : {
      // Use individual fields
      host: process.env.REDIS_HOST || 'localhost',
      port: parseInt(process.env.REDIS_PORT || '6379'),
      password: process.env.REDIS_PASSWORD || undefined,
    };

// Create Redis client with retry strategy and TLS support
// Note: This instance is for general Redis operations
export const redis = new Redis(redisConfig, {
  retryStrategy: (times: number) => {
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
export function getBullMQRedisConnection(): Redis {
  // BullMQ requires maxRetriesPerRequest to be null
  const bullMQOptions: any = {
    maxRetriesPerRequest: null, // Required by BullMQ
    retryStrategy: (times: number) => {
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
    return new Redis(process.env.REDIS_URL, bullMQOptions);
  }

  // Otherwise, merge individual fields with BullMQ options
  return new Redis({
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379'),
    password: process.env.REDIS_PASSWORD || undefined,
    ...bullMQOptions,
  });
}

// Handle connection events
redis.on('connect', () => {
  console.log('[Redis] Connected to Redis server');
});

redis.on('error', (error) => {
  console.error('[Redis] Connection error:', error);
});

redis.on('close', () => {
  console.log('[Redis] Connection closed');
});

/**
 * Test Redis connection
 */
export async function testRedisConnection(): Promise<boolean> {
  try {
    await redis.ping();
    console.log('[Redis] Connection test successful');
    return true;
  } catch (error) {
    console.error('[Redis] Connection test failed:', error);
    return false;
  }
}

/**
 * Close Redis connection
 */
export async function closeRedis(): Promise<void> {
  await redis.quit();
  console.log('[Redis] Connection closed');
}
