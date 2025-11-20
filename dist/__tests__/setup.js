"use strict";
/**
 * Test Setup
 *
 * Global test configuration and mocks
 */
// Set test environment
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/order_engine_test';
process.env.REDIS_HOST = process.env.TEST_REDIS_HOST || 'localhost';
process.env.REDIS_PORT = process.env.TEST_REDIS_PORT || '6379';
// Increase timeout for integration tests
jest.setTimeout(30000);
//# sourceMappingURL=setup.js.map