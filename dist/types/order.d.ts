/**
 * Order Types and Status Definitions
 *
 * This file contains all TypeScript interfaces and enums related to orders,
 * DEX routing, and execution status.
 */
/**
 * Supported order types
 * - MARKET: Execute immediately at current market price
 * - LIMIT: Execute when target price is reached (not implemented in this version)
 * - SNIPER: Execute on token launch/migration (not implemented in this version)
 */
export declare enum OrderType {
    MARKET = "market",
    LIMIT = "limit",
    SNIPER = "sniper"
}
/**
 * Order execution status lifecycle
 * - pending: Order received and queued
 * - routing: Comparing DEX prices
 * - building: Creating transaction
 * - submitted: Transaction sent to network
 * - confirmed: Transaction successful
 * - failed: Execution failed
 */
export declare enum OrderStatus {
    PENDING = "pending",
    ROUTING = "routing",
    BUILDING = "building",
    SUBMITTED = "submitted",
    CONFIRMED = "confirmed",
    FAILED = "failed"
}
/**
 * Supported DEX exchanges
 */
export declare enum DexName {
    RAYDIUM = "raydium",
    METEORA = "meteora"
}
/**
 * DEX quote response structure
 */
export interface DexQuote {
    price: number;
    fee: number;
    amountOut: number;
    dex: DexName;
}
/**
 * Order submission request from client
 */
export interface OrderRequest {
    type: OrderType;
    tokenIn: string;
    tokenOut: string;
    amountIn: number;
    slippageTolerance?: number;
    limitPrice?: number;
}
/**
 * Order entity stored in database
 */
export interface Order {
    id: string;
    type: OrderType;
    tokenIn: string;
    tokenOut: string;
    amountIn: number;
    amountOut?: number;
    slippageTolerance: number;
    limitPrice?: number;
    status: OrderStatus;
    selectedDex?: DexName;
    executionPrice?: number;
    txHash?: string;
    errorMessage?: string;
    createdAt: Date;
    updatedAt: Date;
    confirmedAt?: Date;
}
/**
 * WebSocket status update message
 */
export interface StatusUpdate {
    orderId: string;
    status: OrderStatus;
    message?: string;
    txHash?: string;
    error?: string;
    executionPrice?: number;
    amountOut?: number;
    selectedDex?: DexName;
}
/**
 * DEX execution result
 */
export interface ExecutionResult {
    success: boolean;
    txHash?: string;
    executedPrice: number;
    amountOut: number;
    error?: string;
}
//# sourceMappingURL=order.d.ts.map