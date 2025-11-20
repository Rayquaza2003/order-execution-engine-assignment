"use strict";
/**
 * Order Types and Status Definitions
 *
 * This file contains all TypeScript interfaces and enums related to orders,
 * DEX routing, and execution status.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.DexName = exports.OrderStatus = exports.OrderType = void 0;
/**
 * Supported order types
 * - MARKET: Execute immediately at current market price
 * - LIMIT: Execute when target price is reached (not implemented in this version)
 * - SNIPER: Execute on token launch/migration (not implemented in this version)
 */
var OrderType;
(function (OrderType) {
    OrderType["MARKET"] = "market";
    OrderType["LIMIT"] = "limit";
    OrderType["SNIPER"] = "sniper";
})(OrderType || (exports.OrderType = OrderType = {}));
/**
 * Order execution status lifecycle
 * - pending: Order received and queued
 * - routing: Comparing DEX prices
 * - building: Creating transaction
 * - submitted: Transaction sent to network
 * - confirmed: Transaction successful
 * - failed: Execution failed
 */
var OrderStatus;
(function (OrderStatus) {
    OrderStatus["PENDING"] = "pending";
    OrderStatus["ROUTING"] = "routing";
    OrderStatus["BUILDING"] = "building";
    OrderStatus["SUBMITTED"] = "submitted";
    OrderStatus["CONFIRMED"] = "confirmed";
    OrderStatus["FAILED"] = "failed";
})(OrderStatus || (exports.OrderStatus = OrderStatus = {}));
/**
 * Supported DEX exchanges
 */
var DexName;
(function (DexName) {
    DexName["RAYDIUM"] = "raydium";
    DexName["METEORA"] = "meteora";
})(DexName || (exports.DexName = DexName = {}));
//# sourceMappingURL=order.js.map