"use strict";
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
Object.defineProperty(exports, "__esModule", { value: true });
exports.mockDexRouter = exports.MockDexRouter = void 0;
const order_1 = require("../types/order");
/**
 * Simulate network delay
 * @param ms Milliseconds to wait
 */
function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}
/**
 * Generate a mock transaction hash
 * @returns Mock Solana transaction hash (base58 encoded, 88 chars)
 */
function generateMockTxHash() {
    const chars = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
    let hash = '';
    for (let i = 0; i < 88; i++) {
        hash += chars[Math.floor(Math.random() * chars.length)];
    }
    return hash;
}
/**
 * Mock DEX Router
 *
 * Simulates fetching quotes from Raydium and Meteora,
 * comparing prices, and executing swaps.
 */
class MockDexRouter {
    /**
     * Base price for simulation (in reality, this would come from on-chain data)
     * This represents the "true" market price
     */
    basePrice = 1.0;
    /**
     * Get quote from Raydium DEX
     * Simulates network latency and price variance
     *
     * @param tokenIn Input token address
     * @param tokenOut Output token address
     * @param amountIn Amount of input token
     * @returns Quote with price, fee, and expected output
     */
    async getRaydiumQuote(_tokenIn, _tokenOut, amountIn) {
        // Simulate network delay (200ms average)
        await sleep(150 + Math.random() * 100);
        // Simulate price variance: Raydium typically has slightly higher prices
        // Price variance: 98% to 102% of base price
        const priceVariance = 0.98 + Math.random() * 0.04;
        const price = this.basePrice * priceVariance;
        // Raydium fee: 0.3% (0.003)
        const fee = 0.003;
        const amountOut = amountIn * price * (1 - fee);
        console.log(`[DEX Router] Raydium quote: ${amountIn} → ${amountOut.toFixed(4)} (price: ${price.toFixed(4)}, fee: ${(fee * 100).toFixed(2)}%)`);
        return {
            price,
            fee,
            amountOut,
            dex: order_1.DexName.RAYDIUM,
        };
    }
    /**
     * Get quote from Meteora DEX
     * Simulates network latency and price variance
     *
     * @param tokenIn Input token address
     * @param tokenOut Output token address
     * @param amountIn Amount of input token
     * @returns Quote with price, fee, and expected output
     */
    async getMeteoraQuote(_tokenIn, _tokenOut, amountIn) {
        // Simulate network delay (200ms average)
        await sleep(150 + Math.random() * 100);
        // Simulate price variance: Meteora typically has slightly lower prices
        // Price variance: 97% to 102% of base price
        const priceVariance = 0.97 + Math.random() * 0.05;
        const price = this.basePrice * priceVariance;
        // Meteora fee: 0.2% (0.002)
        const fee = 0.002;
        const amountOut = amountIn * price * (1 - fee);
        console.log(`[DEX Router] Meteora quote: ${amountIn} → ${amountOut.toFixed(4)} (price: ${price.toFixed(4)}, fee: ${(fee * 100).toFixed(2)}%)`);
        return {
            price,
            fee,
            amountOut,
            dex: order_1.DexName.METEORA,
        };
    }
    /**
     * Get quotes from both DEXs concurrently
     *
     * @param tokenIn Input token address
     * @param tokenOut Output token address
     * @param amountIn Amount of input token
     * @returns Array of quotes from both DEXs
     */
    async getAllQuotes(tokenIn, tokenOut, amountIn) {
        // Fetch quotes from both DEXs in parallel
        const [raydiumQuote, meteoraQuote] = await Promise.all([
            this.getRaydiumQuote(tokenIn, tokenOut, amountIn),
            this.getMeteoraQuote(tokenIn, tokenOut, amountIn),
        ]);
        return [raydiumQuote, meteoraQuote];
    }
    /**
     * Select the best DEX based on output amount
     * The DEX that gives the most output tokens wins
     *
     * @param quotes Array of quotes from different DEXs
     * @returns Best quote
     */
    selectBestDex(quotes) {
        if (quotes.length === 0) {
            throw new Error('No quotes available');
        }
        // Sort by amountOut (descending) - best price gives most output
        const sortedQuotes = [...quotes].sort((a, b) => b.amountOut - a.amountOut);
        const bestQuote = sortedQuotes[0];
        console.log(`[DEX Router] Selected ${bestQuote.dex} (output: ${bestQuote.amountOut.toFixed(4)}, price: ${bestQuote.price.toFixed(4)})`);
        return bestQuote;
    }
    /**
     * Execute swap on selected DEX
     * Simulates transaction building, submission, and confirmation
     *
     * @param dex Selected DEX name
     * @param order Order details
     * @returns Execution result with transaction hash and final price
     */
    async executeSwap(dex, order) {
        console.log(`[DEX Router] Executing swap on ${dex} for order ${order.id}`);
        // Simulate transaction building (500ms - 1s)
        await sleep(500 + Math.random() * 500);
        // Simulate network submission and confirmation (2-3 seconds total)
        await sleep(1500 + Math.random() * 1000);
        // Simulate occasional failures (5% failure rate for testing)
        const shouldFail = Math.random() < 0.05;
        if (shouldFail) {
            const errorMessages = [
                'Insufficient liquidity',
                'Slippage tolerance exceeded',
                'Network timeout',
                'Transaction rejected',
            ];
            const error = errorMessages[Math.floor(Math.random() * errorMessages.length)];
            console.log(`[DEX Router] Swap failed on ${dex}: ${error}`);
            return {
                success: false,
                executedPrice: 0,
                amountOut: 0,
                error,
            };
        }
        // Generate mock transaction hash
        const txHash = generateMockTxHash();
        // Final execution price might differ slightly from quote due to slippage
        const slippage = (Math.random() - 0.5) * 0.01; // ±0.5% slippage
        const finalPrice = order.executionPrice ? order.executionPrice * (1 + slippage) : 1.0;
        const amountOut = order.amountIn * finalPrice * (1 - (dex === order_1.DexName.RAYDIUM ? 0.003 : 0.002));
        console.log(`[DEX Router] Swap successful on ${dex}: txHash=${txHash}, price=${finalPrice.toFixed(4)}, amountOut=${amountOut.toFixed(4)}`);
        return {
            success: true,
            txHash,
            executedPrice: finalPrice,
            amountOut,
        };
    }
    /**
     * Update base price (for simulation purposes)
     * In production, this would fetch real market prices
     *
     * @param price New base price
     */
    setBasePrice(price) {
        this.basePrice = price;
        console.log(`[DEX Router] Base price updated to ${price}`);
    }
}
exports.MockDexRouter = MockDexRouter;
// Export singleton instance
exports.mockDexRouter = new MockDexRouter();
//# sourceMappingURL=mockDexRouter.js.map