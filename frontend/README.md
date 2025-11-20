# Frontend Dashboard

A simple web interface for the Order Execution Engine.

## Features

- 📊 Submit market orders
- 🔴 Real-time WebSocket status updates
- 📝 Order history tracking
- 🎨 Modern, responsive UI

## Usage

1. **Make sure the backend is running:**

   ```bash
   npm run dev
   ```

2. **Open the frontend:**
   - Simply open `index.html` in your browser
   - Or use a local server:

     ```bash
     # Using Python
     python3 -m http.server 8080

     # Using Node.js (if you have http-server installed)
     npx http-server -p 8080
     ```

3. **Access the dashboard:**
   - Open `http://localhost:8080` (or the port you chose)
   - The frontend will connect to the backend at `http://localhost:3000`

## Configuration

If your backend is running on a different port or host, edit the `API_BASE` constant in `index.html`:

```javascript
const API_BASE = 'http://localhost:3000'; // Change this if needed
```

## Features

- **Order Submission**: Fill in the form and submit market orders
- **Real-time Updates**: Watch order status change in real-time via WebSocket
- **Order History**: See all submitted orders with their current status
- **Connection Status**: Visual indicator for WebSocket connection

## Browser Compatibility

Works in all modern browsers that support:

- Fetch API
- WebSocket API
- ES6 JavaScript

## Notes

- This is a simple static HTML file - no build process required
- For production, you might want to use a framework like React, Vue, or Angular
- The frontend connects to the backend via REST API and WebSocket
