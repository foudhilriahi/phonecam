const http = require('http');
const https = require('https');
const path = require('path');
const fs = require('fs');

const PORT = process.env.PORT || 8080;

const MIME = {
  '.html': 'text/html',
  '.js':   'application/javascript',
  '.css':  'text/css',
  '.ico':  'image/x-icon',
};

const clients = new Map(); // room -> { pc: res, phone: res }

const requestHandler = (req, res) => {
  const urlPath = req.url.split('?')[0];

  if (urlPath === '/api/ip') {
    const os = require('os');
    const interfaces = os.networkInterfaces();
    let ip = 'localhost';
    for (const name of Object.keys(interfaces)) {
      for (const iface of interfaces[name]) {
        if (iface.family === 'IPv4' && !iface.internal) {
          ip = iface.address;
          break;
        }
      }
      if (ip !== 'localhost') break;
    }
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-cache' });
    return res.end(JSON.stringify({ ip }));
  }

  if (urlPath === '/api/events') {
    const query = new URLSearchParams(req.url.split('?')[1]);
    const room = query.get('room');
    const role = query.get('role');
    
    console.log(`[SSE] New connection: Room=${room}, Role=${role}`);

    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
      'Access-Control-Allow-Origin': '*'
    });
    
    // Send initial padding/comment for Safari
    res.write(':ok\n\n');
    
    if (!clients.has(room)) clients.set(room, {});
    clients.get(room)[role] = res;
    
    req.on('close', () => {
      console.log(`[SSE] Closed: Room=${room}, Role=${role}`);
      if (clients.has(room)) {
        delete clients.get(room)[role];
        const otherRole = role === 'pc' ? 'phone' : 'pc';
        const otherRes = clients.get(room)[otherRole];
        if (otherRes) {
          try { otherRes.write(`data: {"type":"peer_left"}\n\n`); } catch(e) {}
        }
        if (!clients.get(room).pc && !clients.get(room).phone) {
          clients.delete(room);
        }
      }
    });
    return;
  }

  if (urlPath === '/api/send') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      try {
        const msg = JSON.parse(body);
        const room = msg.room;
        const role = msg.role;
        const otherRole = role === 'pc' ? 'phone' : 'pc';
        
        console.log(`[SIGNAL] From=${role}, Room=${room}, Type=${msg.type}`);

        if (msg.type === 'join') {
          const c = clients.get(room);
          if (c && c.pc && c.phone) {
            console.log(`[SIGNAL] Room ${room} is ready!`);
            c.pc.write(`data: {"type":"ready"}\n\n`);
            c.phone.write(`data: {"type":"ready"}\n\n`);
          }
        } else {
          const c = clients.get(room);
          if (c && c[otherRole]) {
            c[otherRole].write(`data: ${JSON.stringify(msg)}\n\n`);
          }
        }
      } catch(e) {
        console.error('[SIGNAL] Error parsing body', e);
      }
      res.writeHead(200);
      res.end('ok');
    });
    return;
  }

  const safePath = urlPath === '/' ? '/pc.html' : urlPath;
  const filePath = path.join(__dirname, '../web', safePath);

  if (!filePath.startsWith(path.join(__dirname, '../web'))) {
    res.writeHead(403);
    return res.end('Forbidden');
  }

  if (!fs.existsSync(filePath)) {
    res.writeHead(404);
    return res.end('Not found');
  }

  const ext = path.extname(filePath);
  res.writeHead(200, {
    'Content-Type': MIME[ext] || 'text/plain',
    'Cache-Control': 'no-cache',
  });
  fs.createReadStream(filePath).pipe(res);
};

let httpServer;
let isHttps = false;
try {
  const options = {
    key: fs.readFileSync(path.join(__dirname, 'server.key')),
    cert: fs.readFileSync(path.join(__dirname, 'server.cert'))
  };
  httpServer = https.createServer(options, requestHandler);
  isHttps = true;
} catch (e) {
  httpServer = http.createServer(requestHandler);
}

httpServer.listen(PORT, () => {
  const protocol = isHttps ? 'https' : 'http';
  console.log(`📡 Signaling server running on ${protocol}://localhost:${PORT}`);
  if (isHttps) console.log(`🔒 HTTPS enabled (required for iOS camera access)`);
});
