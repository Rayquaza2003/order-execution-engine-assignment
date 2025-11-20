/**
 * WebSocket Manager Tests
 * 
 * Tests for WebSocket connection management and message broadcasting.
 */

import { webSocketManager } from '../../services/webSocketManager';
import { OrderStatus } from '../../types/order';

// Mock WebSocket
class MockWebSocket {
  readyState: number = 1; // OPEN
  onclose: ((event: any) => void) | null = null;
  onerror: ((event: any) => void) | null = null;
  onmessage: ((event: any) => void) | null = null;

  send(data: string) {
    // Mock send
  }

  close() {
    this.readyState = 3; // CLOSED
    if (this.onclose) {
      this.onclose({});
    }
  }
}

describe('WebSocket Manager', () => {
  let mockWs: MockWebSocket;

  beforeEach(() => {
    mockWs = new MockWebSocket();
    // Clear all connections
    (webSocketManager as any).closeAllConnections();
  });

  describe('registerConnection', () => {
    it('should register a WebSocket connection', () => {
      webSocketManager.registerConnection('order-1', mockWs as any);

      expect(webSocketManager.getActiveConnections()).toBe(1);
    });

    it('should replace existing connection for same order', () => {
      const ws1 = new MockWebSocket();
      const ws2 = new MockWebSocket();

      webSocketManager.registerConnection('order-1', ws1 as any);
      expect(webSocketManager.getActiveConnections()).toBe(1);

      webSocketManager.registerConnection('order-1', ws2 as any);
      expect(webSocketManager.getActiveConnections()).toBe(1);
    });
  });

  describe('sendStatusUpdate', () => {
    it('should send status update to connected client', async () => {
      const sendSpy = jest.spyOn(mockWs, 'send');
      webSocketManager.registerConnection('order-1', mockWs as any);

      await webSocketManager.sendStatusUpdate('order-1', {
        orderId: 'order-1',
        status: OrderStatus.ROUTING,
        message: 'Routing order',
      });

      expect(sendSpy).toHaveBeenCalled();
      const sentData = JSON.parse(sendSpy.mock.calls[0][0]);
      expect(sentData.status).toBe(OrderStatus.ROUTING);
    });

    it('should handle missing connection gracefully', async () => {
      // No connection registered
      await expect(
        webSocketManager.sendStatusUpdate('non-existent', {
          orderId: 'non-existent',
          status: OrderStatus.PENDING,
        })
      ).resolves.not.toThrow();
    });

    it('should handle closed connection', async () => {
      mockWs.readyState = 3; // CLOSED
      webSocketManager.registerConnection('order-1', mockWs as any);

      await webSocketManager.sendStatusUpdate('order-1', {
        orderId: 'order-1',
        status: OrderStatus.PENDING,
      });

      // Connection should be removed
      expect(webSocketManager.getActiveConnections()).toBe(0);
    });
  });

  describe('closeConnection', () => {
    it('should close and remove connection', () => {
      const closeSpy = jest.spyOn(mockWs, 'close');
      webSocketManager.registerConnection('order-1', mockWs as any);

      webSocketManager.closeConnection('order-1');

      expect(closeSpy).toHaveBeenCalled();
      expect(webSocketManager.getActiveConnections()).toBe(0);
    });
  });

  describe('getActiveConnections', () => {
    it('should return correct number of active connections', () => {
      expect(webSocketManager.getActiveConnections()).toBe(0);

      webSocketManager.registerConnection('order-1', new MockWebSocket() as any);
      expect(webSocketManager.getActiveConnections()).toBe(1);

      webSocketManager.registerConnection('order-2', new MockWebSocket() as any);
      expect(webSocketManager.getActiveConnections()).toBe(2);
    });
  });
});

