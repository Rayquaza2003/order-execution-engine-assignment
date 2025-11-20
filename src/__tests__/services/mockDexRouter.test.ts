/**
 * Mock DEX Router Tests
 * 
 * Tests for DEX routing logic, quote comparison, and execution simulation.
 */

import { MockDexRouter } from '../../services/mockDexRouter';
import { DexName } from '../../types/order';

describe('MockDexRouter', () => {
  let router: MockDexRouter;

  beforeEach(() => {
    router = new MockDexRouter();
  });

  describe('getRaydiumQuote', () => {
    it('should return a valid quote from Raydium', async () => {
      const quote = await router.getRaydiumQuote('tokenIn', 'tokenOut', 100);

      expect(quote).toHaveProperty('price');
      expect(quote).toHaveProperty('fee');
      expect(quote).toHaveProperty('amountOut');
      expect(quote).toHaveProperty('dex', DexName.RAYDIUM);
      expect(quote.fee).toBe(0.003); // 0.3% fee
      expect(quote.price).toBeGreaterThan(0);
      expect(quote.amountOut).toBeGreaterThan(0);
    });

    it('should calculate amountOut correctly considering fee', async () => {
      router.setBasePrice(1.0);
      const quote = await router.getRaydiumQuote('tokenIn', 'tokenOut', 100);

      // amountOut should be less than amountIn * price due to fee
      const expectedMax = 100 * quote.price;
      expect(quote.amountOut).toBeLessThan(expectedMax);
      expect(quote.amountOut).toBeGreaterThan(expectedMax * 0.99); // At least 99% after fee
    });
  });

  describe('getMeteoraQuote', () => {
    it('should return a valid quote from Meteora', async () => {
      const quote = await router.getMeteoraQuote('tokenIn', 'tokenOut', 100);

      expect(quote).toHaveProperty('price');
      expect(quote).toHaveProperty('fee');
      expect(quote).toHaveProperty('amountOut');
      expect(quote).toHaveProperty('dex', DexName.METEORA);
      expect(quote.fee).toBe(0.002); // 0.2% fee
      expect(quote.price).toBeGreaterThan(0);
      expect(quote.amountOut).toBeGreaterThan(0);
    });

    it('should have lower fee than Raydium', async () => {
      const raydiumQuote = await router.getRaydiumQuote('tokenIn', 'tokenOut', 100);
      const meteoraQuote = await router.getMeteoraQuote('tokenIn', 'tokenOut', 100);

      expect(meteoraQuote.fee).toBeLessThan(raydiumQuote.fee);
    });
  });

  describe('getAllQuotes', () => {
    it('should fetch quotes from both DEXs concurrently', async () => {
      const startTime = Date.now();
      const quotes = await router.getAllQuotes('tokenIn', 'tokenOut', 100);
      const duration = Date.now() - startTime;

      expect(quotes).toHaveLength(2);
      expect(quotes[0].dex).toBeDefined();
      expect(quotes[1].dex).toBeDefined();
      // Should complete in roughly the time of one request (parallel execution)
      expect(duration).toBeLessThan(500); // Less than 500ms if parallel
    });

    it('should return quotes from both DEXs', async () => {
      const quotes = await router.getAllQuotes('tokenIn', 'tokenOut', 100);

      const dexNames = quotes.map((q) => q.dex);
      expect(dexNames).toContain(DexName.RAYDIUM);
      expect(dexNames).toContain(DexName.METEORA);
    });
  });

  describe('selectBestDex', () => {
    it('should select DEX with highest amountOut', async () => {
      const quotes = await router.getAllQuotes('tokenIn', 'tokenOut', 100);
      const bestQuote = router.selectBestDex(quotes);

      // Best quote should have highest amountOut
      quotes.forEach((quote) => {
        expect(bestQuote.amountOut).toBeGreaterThanOrEqual(quote.amountOut);
      });
    });

    it('should throw error if no quotes provided', () => {
      expect(() => router.selectBestDex([])).toThrow('No quotes available');
    });
  });

  describe('executeSwap', () => {
    it('should execute swap successfully', async () => {
      const order = {
        id: 'test-order-id',
        type: 'market' as any,
        tokenIn: 'tokenIn',
        tokenOut: 'tokenOut',
        amountIn: 100,
        slippageTolerance: 0.01,
        status: 'pending' as any,
        createdAt: new Date(),
        updatedAt: new Date(),
        selectedDex: DexName.RAYDIUM,
        executionPrice: 1.0,
      };

      const result = await router.executeSwap(DexName.RAYDIUM, order);

      // Most of the time it should succeed (95% success rate)
      if (result.success) {
        expect(result).toHaveProperty('txHash');
        expect(result.txHash).toHaveLength(88); // Solana tx hash length
        expect(result.executedPrice).toBeGreaterThan(0);
        expect(result.amountOut).toBeGreaterThan(0);
      } else {
        expect(result).toHaveProperty('error');
        expect(result.success).toBe(false);
      }
    }, 10000); // Increase timeout for execution test
  });
});

