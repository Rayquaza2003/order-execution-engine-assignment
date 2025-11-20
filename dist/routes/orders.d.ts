/**
 * Order Routes
 *
 * HTTP and WebSocket endpoints for order execution.
 *
 * POST /api/orders/execute - Submit new order
 * WebSocket upgrade on same endpoint for status updates
 */
import { FastifyInstance } from 'fastify';
/**
 * Register order routes
 *
 * @param fastify Fastify instance
 */
export declare function registerOrderRoutes(fastify: FastifyInstance): Promise<void>;
//# sourceMappingURL=orders.d.ts.map