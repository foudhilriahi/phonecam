const WebSocket = require('ws');
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'; // ignore self-signed
const ws = new WebSocket('wss://localhost:8080');
ws.on('open', () => {
  console.log('Connected!');
  ws.close();
});
ws.on('error', (e) => console.error('Error:', e.message));
