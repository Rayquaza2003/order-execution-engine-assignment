/**
 * Database Configuration and Connection
 *
 * Handles PostgreSQL connection and provides database utilities.
 * Uses connection pooling for better performance.
 */
import { Pool, PoolClient } from 'pg';
declare const pool: Pool;
/**
 * Execute a database query
 * @param text SQL query string
 * @param params Query parameters
 * @returns Query result
 */
export declare function query(text: string, params?: any[]): Promise<import("pg").QueryResult<any>>;
/**
 * Get a client from the pool for transactions
 * @returns Pool client
 */
export declare function getClient(): Promise<PoolClient>;
/**
 * Test database connection
 */
export declare function testDatabaseConnection(): Promise<boolean>;
/**
 * Initialize database schema
 * Creates tables if they don't exist
 */
export declare function initializeDatabase(): Promise<void>;
/**
 * Close database connection pool
 */
export declare function closeDatabase(): Promise<void>;
export default pool;
//# sourceMappingURL=database.d.ts.map