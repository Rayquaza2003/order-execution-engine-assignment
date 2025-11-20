# Order Execution Engine

A high-performance order execution engine with DEX routing and real-time WebSocket status updates. This system processes market orders by comparing prices across multiple DEXs (Raydium and Meteora) and executing trades on the best available venue.

## 🎯 Features

- **Market Order Execution**: Immediate execution at current market price
- **DEX Routing**: Automatically compares prices from Raydium and Meteora, routes to best venue
- **Real-time Updates**: WebSocket streaming of order status (pending → routing → building → submitted → confirmed)
- **Queue Management**: Handles up to 10 concurrent orders, processes 100 orders/minute
- **Error Handling**: Exponential backoff retry logic (max 3 attempts)
- **Order History**: PostgreSQL database for persistent order storage
- **RESTful API**: Clean HTTP endpoints for order submission and status queries

## 🏗️ Architecture

### Why Market Orders?

Market orders are the simplest and most commonly used order type. They execute immediately at the best available price, making them ideal for demonstrating the routing and execution flow. The engine can be extended to support Limit and Sniper orders by:

- **Limit Orders**: Add price monitoring service that checks current price against limit price, executes when condition is met
- **Sniper Orders**: Add token launch detection service that monitors new token listings and executes on launch events

### System Components

```
┌─────────────┐
│   Client    │
└──────┬──────┘
       │
       │ POST /api/orders/execute
       ▼
┌─────────────────┐
│  Fastify Server │
└────────┬────────┘
         │
         ├──► WebSocket Manager (Status Updates)
         │
         ├──► Order Service (Business Logic)
         │
         ├──► Order Queue (BullMQ + Redis)
         │    │
         │    └──► Worker (Concurrent Processing)
         │
         ├──► DEX Router (Price Comparison)
         │    ├──► Raydium Quote
         │    └──► Meteora Quote
         │
         └──► PostgreSQL (Order History)
```

### Order Flow

1. **Order Submission**: Client sends POST request with order details
2. **Validation**: System validates order and creates database record
3. **Queue**: Order added to processing queue
4. **Routing**: Fetches quotes from both DEXs concurrently, selects best price
5. **Building**: Creates transaction for selected DEX
6. **Execution**: Executes swap on chosen DEX
7. **Confirmation**: Updates order status and sends final WebSocket update

## 🚀 Quick Start

> **💡 Prefer Cloud Setup?** Check out [CLOUD_SETUP.md](./CLOUD_SETUP.md) for free cloud services (Neon PostgreSQL + Upstash Redis)

### Prerequisites

- Node.js 18+ and npm
- PostgreSQL 14+
- Redis 6+

### Installation

#### Option 1: Using Docker Compose (Recommended)

1. **Clone the repository**

   ```bash
   git clone <repository-url>
   cd ankur
   ```

2. **Start PostgreSQL and Redis with Docker Compose**

   ```bash
   docker-compose up -d
   ```

3. **Install dependencies**

   ```bash
   npm install
   ```

4. **Set up environment variables**

   ```bash
   cp .env.example .env
   ```

   The default `.env` values work with Docker Compose setup.

5. **Run the application**

   ```bash
   # Development mode (with hot reload)
   npm run dev

   # Production mode
   npm run build
   npm start
   ```

#### Option 2: Manual Setup

1. **Clone the repository**

   ```bash
   git clone <repository-url>
   cd ankur
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Set up environment variables**

   ```bash
   cp .env.example .env
   ```

   Edit `.env` with your configuration:

   ```env
   PORT=3000
   DATABASE_URL=postgresql://postgres:postgres@localhost:5432/order_engine
   REDIS_HOST=localhost
   REDIS_PORT=6379
   ```

4. **Set up database**

   ```bash
   # Create database
   createdb order_engine

   # Tables are created automatically on first run
   ```

5. **Start Redis**

   ```bash
   redis-server
   ```

6. **Run the application**

   ```bash
   # Development mode (with hot reload)
   npm run dev

   # Production mode
   npm run build
   npm start
   ```

The server will start on `http://localhost:3000`

## 📚 API Documentation

### Endpoints

#### POST `/api/orders/execute`

Submit a new market order for execution.

**Request Body:**

```json
{
  "type": "market",
  "tokenIn": "So11111111111111111111111111111111111111112",
  "tokenOut": "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
  "amountIn": 100,
  "slippageTolerance": 0.01
}
```

**Response:**

```json
{
  "orderId": "uuid",
  "status": "pending",
  "message": "Order received and queued. Connect to WebSocket for status updates.",
  "websocketUrl": "/api/orders/{orderId}/status"
}
```

#### GET `/api/orders/:orderId`

Get order details by ID.

**Response:**

```json
{
  "id": "uuid",
  "type": "market",
  "tokenIn": "...",
  "tokenOut": "...",
  "amountIn": 100,
  "status": "confirmed",
  "selectedDex": "meteora",
  "executionPrice": 1.01,
  "txHash": "...",
  "createdAt": "2024-01-01T00:00:00Z",
  "confirmedAt": "2024-01-01T00:00:05Z"
}
```

#### WebSocket `/api/orders/:orderId/status`

Real-time status updates for an order.

**Connection:**

```javascript
const ws = new WebSocket('ws://localhost:3000/api/orders/{orderId}/status');
```

**Status Updates:**

```json
{
  "orderId": "uuid",
  "status": "routing",
  "message": "Comparing DEX prices",
  "selectedDex": "meteora"
}
```

**Status Lifecycle:**

- `pending` - Order received and queued
- `routing` - Comparing DEX prices
- `building` - Creating transaction
- `submitted` - Transaction sent to network
- `confirmed` - Transaction successful (includes txHash)
- `failed` - Execution failed (includes error)

#### GET `/health`

Basic health check.

#### GET `/health/detailed`

Detailed health check with system status, queue stats, and connection counts.

## 🧪 Testing

Run the test suite:

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage

# Test database connection
npm run test:db

# Test Redis connection
npm run test:redis

# Test concurrent order processing (submit 20 orders)
npm run test:concurrent:20
```

The test suite includes:

- Unit tests for DEX router, order service, validation
- Integration tests for order flow
- Queue behavior tests
- WebSocket lifecycle tests

**Test Coverage:** 10+ tests covering routing logic, queue behavior, and WebSocket lifecycle.

### Testing Concurrent Processing

To visualize and test concurrent order processing:

1. **Start the server**:

   ```bash
   npm run dev
   ```

2. **Open Queue Monitor** (in browser):

   ```
   Open: frontend/queue-monitor.html
   ```

   This shows real-time queue statistics with auto-refresh.

3. **Submit multiple orders** (in terminal):

   ```bash
   # Submit 20 orders (10 concurrent, 10 queued)
   npm run test:concurrent:20

   # Or submit custom number
   node scripts/test-concurrent-orders.js 30
   ```

4. **Watch the queue monitor**:
   - You'll see up to **10 orders in "Active"** status (concurrent processing)
   - Remaining orders will be in **"Waiting"** status (queued)
   - As orders complete, queued orders will start processing automatically
   - Progress bars show utilization (concurrent usage and rate limit)

**What you'll observe:**

- ✅ First 10 orders start processing immediately (concurrent limit)
- ✅ Remaining orders wait in queue
- ✅ As slots free up, queued orders start processing
- ✅ Rate limiting prevents exceeding 100 orders/minute
- ✅ All orders eventually process successfully

## 📦 Project Structure

```
src/
├── config/           # Database and Redis configuration
├── queue/            # BullMQ queue and worker setup
├── repositories/     # Database access layer
├── routes/           # API routes (HTTP + WebSocket)
├── services/         # Business logic
│   ├── mockDexRouter.ts    # DEX routing simulation
│   ├── orderService.ts     # Order processing logic
│   └── webSocketManager.ts # WebSocket connection management
├── types/            # TypeScript type definitions
├── validation/       # Request validation schemas
└── __tests__/        # Test files
```

## 🔧 Configuration

### Environment Variables

| Variable                | Description                          | Default     |
| ----------------------- | ------------------------------------ | ----------- |
| `PORT`                  | Server port                          | `3000`      |
| `DATABASE_URL`          | PostgreSQL connection string         | -           |
| `REDIS_HOST`            | Redis host                           | `localhost` |
| `REDIS_PORT`            | Redis port                           | `6379`      |
| `MAX_CONCURRENT_ORDERS` | Max concurrent order processing      | `10`        |
| `ORDERS_PER_MINUTE`     | Rate limit for order processing      | `100`       |
| `MAX_RETRY_ATTEMPTS`    | Max retry attempts for failed orders | `3`         |

## 🖥️ Frontend Dashboard

A simple web interface is included in the `frontend/` directory.

**Quick Start:**

1. Make sure backend is running: `npm run dev`
2. Open `frontend/index.html` in your browser
3. Submit orders and watch real-time status updates!

See [frontend/README.md](./frontend/README.md) for details.

## 🎬 Demo

### Submitting Multiple Orders

#### Using the Example Script

```bash
# Terminal 1: Start server
npm run dev

# Terminal 2: Submit order and watch status
./examples/submit-order.sh --watch

# Or submit multiple orders simultaneously
for i in {1..3}; do
  ./examples/submit-order.sh &
done
```

#### Using cURL

```bash
# Terminal 1: Start server
npm run dev

# Terminal 2: Submit 3 orders simultaneously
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

### WebSocket Status Updates

```javascript
// Connect to WebSocket for order status
const orderId = 'your-order-id';
const ws = new WebSocket(`ws://localhost:3000/api/orders/${orderId}/status`);

ws.onmessage = (event) => {
  const update = JSON.parse(event.data);
  console.log('Status update:', update);
  // {
  //   orderId: "...",
  //   status: "routing",
  //   message: "Comparing DEX prices",
  //   selectedDex: "meteora"
  // }
};
```

## 📊 Monitoring

### Queue Statistics

Check queue status via health endpoint:

```bash
curl http://localhost:3000/health/detailed
```

Response includes:

- Queue stats (waiting, active, completed, failed)
- Active WebSocket connections
- Database and Redis connection status

### Logs

The application logs all important events:

- Order creation and status updates
- DEX routing decisions
- Queue processing
- WebSocket connections
- Errors and retries

### Environment Setup

1. Set up PostgreSQL database
2. Set up Redis instance
3. Configure environment variables
4. Build and run:
   ```bash
   npm run build
   npm start
   ```

## 🔮 Future Enhancements

- **Limit Orders**: Price monitoring and conditional execution
- **Sniper Orders**: Token launch detection and execution
- **Real DEX Integration**: Replace mock router with actual Raydium/Meteora SDKs
- **Advanced Slippage Protection**: Dynamic slippage adjustment
- **Order Cancellation**: Allow users to cancel pending orders
- **Order History API**: Paginated order history with filters
- **Rate Limiting**: Per-user rate limiting