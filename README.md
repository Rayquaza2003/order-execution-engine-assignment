# Order Execution Engine

A high-performance order execution engine with DEX routing and real-time WebSocket status updates. Processes market orders by comparing prices across Raydium and Meteora DEXs and routing to the best venue.

## 🚀 Live Demo

**Deployed URL**: [https://order-execution-engine-assignment.onrender.com](https://order-execution-engine-assignment.onrender.com)

```bash
# Health check
curl https://order-execution-engine-assignment.onrender.com/health

# Submit an order
curl -X POST https://order-execution-engine-assignment.onrender.com/api/orders/execute \
  -H "Content-Type: application/json" \
  -d '{"type":"market","tokenIn":"So11111111111111111111111111111111111111112","tokenOut":"EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v","amountIn":100}'
```

## 🎯 Features

- **Market Order Execution** - Immediate execution at best available price
- **DEX Routing** - Compares Raydium and Meteora, routes to best price
- **Real-time WebSocket Updates** - Status streaming (pending → routing → building → submitted → confirmed)
- **Queue Management** - 10 concurrent orders, 100 orders/minute with exponential backoff retry
- **Order History** - PostgreSQL persistence with full order lifecycle tracking

## 🏗️ Architecture

### Why Market Orders?

Market orders execute immediately at the best available price, making them ideal for demonstrating routing and execution flow. The system can be extended to support:
- **Limit Orders**: Add price monitoring service
- **Sniper Orders**: Add token launch detection service

### System Flow

```
Client → POST /api/orders/execute → Fastify Server
                                          ↓
                    ┌─────────────────────┴─────────────────────┐
                    ↓                     ↓                     ↓
            WebSocket Manager      Order Queue           Order Service
                    ↓              (BullMQ+Redis)              ↓
            Status Updates              ↓                 DEX Router
                                   Worker Pool      (Raydium + Meteora)
                                        ↓                     ↓
                                   PostgreSQL ←──────────────┘
```

**Order Lifecycle**: Submit → Validate → Queue → Route (compare DEXs) → Build → Execute → Confirm

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- PostgreSQL database (cloud recommended: [Neon](https://neon.tech) free tier)
- Redis instance (cloud recommended: [Upstash](https://redis.io/) free tier)

### Installation

```bash
# Clone and install
git clone <repository-url>
cd order-execution-engine
npm install

# Configure environment
cp .env.example .env
# Edit .env with your database credentials

# Run
npm run dev                    # Development mode
npm run build && npm start     # Production mode
```

Server starts on `http://localhost:3000`. Database tables are created automatically.

## 📚 API Documentation

### Core Endpoints

**POST `/api/orders/execute`** - Submit market order
```json
{
  "type": "market",
  "tokenIn": "So11111111111111111111111111111111111111112",
  "tokenOut": "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
  "amountIn": 100,
  "slippageTolerance": 0.01
}
```

**GET `/api/orders/:orderId`** - Get order details

**WebSocket `/api/orders/:orderId/status`** - Real-time status updates
```javascript
const ws = new WebSocket('ws://localhost:3000/api/orders/{orderId}/status');
ws.onmessage = (event) => console.log(JSON.parse(event.data));
```

**Status Lifecycle**: `pending` → `routing` → `building` → `submitted` → `confirmed`/`failed`

**GET `/health`** - Basic health check  
**GET `/health/detailed`** - System status with queue stats

### Additional Endpoints

**GET `/api/queue/stats`** - Queue statistics  
**POST `/api/queue/clear`** - Clear all queue jobs

## 🧪 Testing

```bash
npm test                  # Run all tests (29 tests)
npm run test:coverage     # Coverage report
npm run test:watch        # Watch mode
```

**Test Coverage**: 29 unit/integration tests covering routing logic, queue behavior, WebSocket lifecycle, and order flow.

**Visual Testing**: Open `frontend/queue-monitor.html` in your browser to watch real-time queue processing.

## 📦 Project Structure

```
src/
├── config/           # Database and Redis configuration
├── queue/            # BullMQ queue and worker
├── repositories/     # Database access layer
├── routes/           # API routes (HTTP + WebSocket)
├── services/         # Business logic (DEX router, order service, WebSocket manager)
├── types/            # TypeScript definitions
├── validation/       # Request validation
└── __tests__/        # Test files
```

## 🔧 Configuration

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | `3000` |
| `DATABASE_URL` | PostgreSQL connection string | - |
| `REDIS_URL` | Redis connection string | - |
| `MAX_CONCURRENT_ORDERS` | Concurrent processing limit | `10` |
| `ORDERS_PER_MINUTE` | Rate limit | `100` |
| `MAX_RETRY_ATTEMPTS` | Retry attempts | `3` |

## 🎬 Demo Usage

### Submit Multiple Orders

```bash
# Start server
npm run dev

# Submit 3 orders simultaneously (in separate terminals or use &)
curl -X POST http://localhost:3000/api/orders/execute \
  -H "Content-Type: application/json" \
  -d '{"type":"market","tokenIn":"So11111111111111111111111111111111111111112","tokenOut":"EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v","amountIn":100}'

curl -X POST http://localhost:3000/api/orders/execute \
  -H "Content-Type: application/json" \
  -d '{"type":"market","tokenIn":"So11111111111111111111111111111111111111112","tokenOut":"EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v","amountIn":200}'

curl -X POST http://localhost:3000/api/orders/execute \
  -H "Content-Type: application/json" \
  -d '{"type":"market","tokenIn":"So11111111111111111111111111111111111111112","tokenOut":"EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v","amountIn":300}'
```

### Monitor Queue

```bash
# Check queue stats via API
curl http://localhost:3000/health/detailed

# Or open frontend/queue-monitor.html in browser for real-time visualization
```

## 🖥️ Frontend Dashboard

Simple web interface included in `frontend/` directory:
1. Start backend: `npm run dev`
2. Open `frontend/index.html` in browser
3. Submit orders and watch real-time updates

## 📊 Monitoring & Logs

The application logs:
- Order creation and status updates
- DEX routing decisions (which DEX chosen and why)
- Queue processing (concurrent orders, retries)
- WebSocket connections
- Errors with retry attempts

Check logs in console or use `/health/detailed` endpoint for system status.

## 🔮 Future Enhancements

- **Limit Orders**: Price monitoring and conditional execution
- **Sniper Orders**: Token launch detection
- **Real DEX Integration**: Replace mock with actual Raydium/Meteora SDKs
- **Order Cancellation**: Cancel pending orders
- **Advanced Features**: Dynamic slippage, per-user rate limiting, order history API

## 📝 Additional Resources

- **Postman Collection**: Import `postman_collection.json` for easy API testing with pre-configured requests
- **Frontend Dashboard**: Open `frontend/index.html` for a web interface to submit orders
- **Queue Monitor**: Open `frontend/queue-monitor.html` for real-time queue visualization

---