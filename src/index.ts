/**
 * Order Execution Engine - Main Entry Point
 *
 * Initializes the Fastify server with HTTP and WebSocket support.
 * Sets up database, Redis, queue, and routes.
 */

import Fastify from 'fastify';
import cors from '@fastify/cors';
import websocket from '@fastify/websocket';
import staticFiles from '@fastify/static';
import path from 'path';
import dotenv from 'dotenv';
import { initializeDatabase, closeDatabase } from './config/database';
import { testRedisConnection, closeRedis } from './config/redis';
import { registerOrderRoutes } from './routes/orders';
import { registerHealthRoutes } from './routes/health';
import { closeQueue } from './queue/orderQueue';
import { webSocketManager } from './services/webSocketManager';

// Load environment variables
dotenv.config();

const PORT = parseInt(process.env.PORT || '3000');
const HOST = process.env.HOST || '0.0.0.0';

/**
 * Create Fastify instance
 */
const fastify = Fastify({
  logger: {
    level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
    transport:
      process.env.NODE_ENV === 'development'
        ? {
            target: 'pino-pretty',
            options: {
              translateTime: 'HH:MM:ss Z',
              ignore: 'pid,hostname',
            },
          }
        : undefined,
  },
});

/**
 * Register plugins
 */
async function registerPlugins() {
  // Enable CORS
  await fastify.register(cors, {
    origin: true, // Allow all origins
  });

  // Enable WebSocket support
  await fastify.register(websocket);

  // Serve static files (frontend)
  await fastify.register(staticFiles, {
    root: path.join(__dirname, '../frontend'),
    prefix: '/',
  });
}

/**
 * Register routes
 */
async function registerRoutes() {
  await registerHealthRoutes(fastify);
  await registerOrderRoutes(fastify);
}

/**
 * Initialize services
 */
async function initializeServices() {
  console.log('[Server] Initializing services...');

  // Initialize database
  try {
    await initializeDatabase();
    console.log('[Server] Database initialized');
  } catch (error: any) {
    console.error('[Server] Failed to initialize database:', error.message);
    console.error('[Server] Please check:');
    console.error('  1. DATABASE_URL is correct in .env file');
    console.error('  2. Database is accessible from your network');
    console.error('  3. SSL/TLS is properly configured (Neon requires sslmode=require)');
    console.error('  4. Firewall allows connections to the database');
    throw error;
  }

  // Test Redis connection
  const redisConnected = await testRedisConnection();
  if (!redisConnected) {
    console.warn('[Server] Redis connection failed - queue may not work properly');
  }

  console.log('[Server] Services initialized');
}

/**
 * Graceful shutdown handler
 */
async function gracefulShutdown(signal: string) {
  console.log(`[Server] Received ${signal}, shutting down gracefully...`);

  try {
    // Close WebSocket connections
    webSocketManager.closeAllConnections();

    // Close queue
    await closeQueue();

    // Close Redis
    await closeRedis();

    // Close database
    await closeDatabase();

    // Close server
    await fastify.close();

    console.log('[Server] Shutdown complete');
    process.exit(0);
  } catch (error) {
    console.error('[Server] Error during shutdown:', error);
    process.exit(1);
  }
}

/**
 * Start server
 */
async function start() {
  try {
    // Register plugins
    await registerPlugins();

    // Initialize services
    await initializeServices();

    // Register routes
    await registerRoutes();

    // Serve index.html for all non-API routes (SPA routing)
    fastify.setNotFoundHandler((request, reply) => {
      // If it's an API route, return 404
      if (request.url.startsWith('/api/')) {
        return reply.status(404).send({ error: 'Not found' });
      }
      // Otherwise serve index.html for frontend routing
      return reply.sendFile('index.html');
    });

    // Start server
    await fastify.listen({ port: PORT, host: HOST });

    console.log(`[Server] Order Execution Engine started on http://${HOST}:${PORT}`);
    console.log(`[Server] Health check: http://${HOST}:${PORT}/health`);
    console.log(`[Server] API docs: http://${HOST}:${PORT}/api/orders/execute`);
  } catch (error) {
    console.error('[Server] Failed to start:', error);
    process.exit(1);
  }
}

// Handle graceful shutdown
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Handle unhandled errors
process.on('unhandledRejection', (error) => {
  console.error('[Server] Unhandled rejection:', error);
});

// Start the server
start();
