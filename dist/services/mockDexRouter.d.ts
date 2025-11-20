/**
 * Mock DEX Router Service
 *
 * Simulates DEX price quotes and execution for Raydium and Meteora.
 * In production, this would use actual SDKs to interact with real DEXs.
 *
 * Why Market Orders?
 * Market orders are the simplest to implement and most commonly used.
 * They execute immediately at the best available price, making them ideal
 * for demonstrating the routing and execution flow. Limit and Sniper orders
 * can be added by extending the order service with price monitoring and
 * conditional execution logic.
 */
import { DexName, DexQuote, ExecutionResult, Order } from '../types/order';
/**
 * Mock DEX Router
 *
 * Simulates fetching quotes from Raydium and Meteora,
 * comparing prices, and executing swaps.
 */
export declare class MockDexRouter {
    /**
     * Base price for simulation (in reality, this would come from on-chain data)
     * This represents the "true" market price
     */
    private basePrice;
    /**
     * Get quote from Raydium DEX
     * Simulates network latency and price variance
     *
     * @param tokenIn Input token address
     * @param tokenOut Output token address
     * @param amountIn Amount of input token
     * @returns Quote with price, fee, and expected output
     */
    getRaydiumQuote(_tokenIn: string, _tokenOut: string, amountIn: number): Promise<DexQuote>;
    /**
     * Get quote from Meteora DEX
     * Simulates network latency and price variance
     *
     * @param tokenIn Input token address
     * @param tokenOut Output token address
     * @param amountIn Amount of input token
     * @returns Quote with price, fee, and expected output
     */
    getMeteoraQuote(_tokenIn: string, _tokenOut: string, amountIn: number): Promise<DexQuote>;
    /**
     * Get quotes from both DEXs concurrently
     *
     * @param tokenIn Input token address
     * @param tokenOut Output token address
     * @param amountIn Amount of input token
     * @returns Array of quotes from both DEXs
     */
    getAllQuotes(tokenIn: string, tokenOut: string, amountIn: number): Promise<DexQuote[]>;
    /**
     * Select the best DEX based on output amount
     * The DEX that gives the most output tokens wins
     *
     * @param quotes Array of quotes from different DEXs
     * @returns Best quote
     */
    selectBestDex(quotes: DexQuote[]): DexQuote;
    /**
     * Execute swap on selected DEX
     * Simulates transaction building, submission, and confirmation
     *
     * @param dex Selected DEX name
     * @param order Order details
     * @returns Execution result with transaction hash and final price
     */
    executeSwap(dex: DexName, order: Order): Promise<ExecutionResult>;
    /**
     * Update base price (for simulation purposes)
     * In production, this would fetch real market prices
     *
     * @param price New base price
     */
    setBasePrice(price: number): void;
}
export declare const mockDexRouter: MockDexRouter;
//# sourceMappingURL=mockDexRouter.d.ts.map