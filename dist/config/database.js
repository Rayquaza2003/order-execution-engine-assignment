"use strict";
/**
 * Database Configuration and Connection
 *
 * Handles PostgreSQL connection and provides database utilities.
 * Uses connection pooling for better performance.
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.query = query;
exports.getClient = getClient;
exports.testDatabaseConnection = testDatabaseConnection;
exports.initializeDatabase = initializeDatabase;
exports.closeDatabase = closeDatabase;
const pg_1 = require("pg");
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
/**
 * Parse DATABASE_URL and ensure SSL is configured for cloud databases
 */
function getDatabaseConfig() {
    const connectionString = process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/order_engine';
    // Check if this is a cloud database (Neon, AWS RDS, etc.)
    const isCloudDatabase = connectionString.includes('neon.tech') ||
        connectionString.includes('amazonaws.com') ||
        connectionString.includes('azure.com') ||
        connectionString.includes('cloud.google.com');
    // Parse connection string to check for SSL
    // const url = new URL(connectionString.replace(/^postgresql:\/\//, 'http://'));
    // const hasSSLParam = url.searchParams.has('sslmode') || url.searchParams.has('ssl');
    // Build config
    const config = {
        connectionString,
        max: 5, // Maximum number of clients in the pool
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 20000, // Increased to 20 seconds for cloud connections
        // SSL configuration for cloud databases
        // Always enable SSL for cloud databases, even if sslmode is in the URL
        ssl: isCloudDatabase
            ? { rejectUnauthorized: false } // Allow self-signed certificates for cloud databases
            : undefined,
    };
    // // If connection string doesn't have sslmode, add it for cloud databases
    // if (isCloudDatabase && !hasSSLParam) {
    //   const separator = connectionString.includes('?') ? '&' : '?';
    //   config.connectionString = `${connectionString}${separator}sslmode=require`;
    // }
    return config;
}
// Create PostgreSQL connection pool
const pool = new pg_1.Pool(getDatabaseConfig());
/**
 * Execute a database query
 * @param text SQL query string
 * @param params Query parameters
 * @returns Query result
 */
async function query(text, params) {
    const start = Date.now();
    try {
        const res = await pool.query(text, params);
        const duration = Date.now() - start;
        console.log(`[DB] Executed query in ${duration}ms: ${text.substring(0, 50)}...`);
        return res;
    }
    catch (error) {
        console.error(`[DB] Query error: ${error}`);
        throw error;
    }
}
/**
 * Get a client from the pool for transactions
 * @returns Pool client
 */
async function getClient() {
    return await pool.connect();
}
/**
 * Test database connection
 */
async function testDatabaseConnection() {
    try {
        const client = await pool.connect();
        await client.query('SELECT NOW()');
        client.release();
        console.log('[DB] Connection test successful');
        return true;
    }
    catch (error) {
        console.error('[DB] Connection test failed:', error.message);
        return false;
    }
}
/**
 * Initialize database schema
 * Creates tables if they don't exist
 */
async function initializeDatabase() {
    // First, test the connection
    console.log('[DB] Testing database connection...');
    const connected = await testDatabaseConnection();
    if (!connected) {
        throw new Error('Cannot connect to database. Please check your DATABASE_URL and network connectivity.');
    }
    try {
        console.log('[DB] Creating database schema...');
        // Create orders table
        await query(`
      CREATE TABLE IF NOT EXISTS orders (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        type VARCHAR(20) NOT NULL,
        token_in VARCHAR(44) NOT NULL,
        token_out VARCHAR(44) NOT NULL,
        amount_in NUMERIC(20, 8) NOT NULL,
        amount_out NUMERIC(20, 8),
        slippage_tolerance NUMERIC(5, 4) DEFAULT 0.01,
        limit_price NUMERIC(20, 8),
        status VARCHAR(20) NOT NULL,
        selected_dex VARCHAR(20),
        execution_price NUMERIC(20, 8),
        tx_hash VARCHAR(88),
        error_message TEXT,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW(),
        confirmed_at TIMESTAMP
      )
    `);
        // Create index on status for faster queries
        await query(`
      CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status)
    `);
        // Create index on created_at for time-based queries
        await query(`
      CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at)
    `);
        console.log('[DB] Database schema initialized successfully');
    }
    catch (error) {
        console.error('[DB] Failed to initialize database:', error.message);
        console.error('[DB] Error details:', error);
        throw error;
    }
}
/**
 * Close database connection pool
 */
async function closeDatabase() {
    await pool.end();
    console.log('[DB] Database connection pool closed');
}
exports.default = pool;
//# sourceMappingURL=database.js.map