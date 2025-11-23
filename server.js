const express = require('express');
const WebSocket = require('ws');
const http = require('http');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

const PORT = 3000;

// Enemy templates
const ENEMIES = [
  { name: 'Ork', strength: 3, stamina: 18, image: 'ork' },
  { name: 'Goblin', strength: 2, stamina: 14, image: 'goblin' },
  { name: 'Troll', strength: 4, stamina: 22, image: 'troll' },
];

// Middleware
app.use(express.json());
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') {
    res.sendStatus(200);
  } else {
    next();
  }
});

// HTTP endpoint to get random enemy
app.get('/api/enemy', (req, res) => {
  const template = ENEMIES[Math.floor(Math.random() * ENEMIES.length)];
  const enemy = {
    ...template,
    strength: template.strength + Math.floor(Math.random() * 3) - 1, // Random variation
    stamina: template.stamina + Math.floor(Math.random() * 6) - 3, // Random variation
  };
  enemy.strength = Math.max(1, enemy.strength);
  enemy.stamina = Math.max(10, enemy.stamina);
  
  res.json(enemy);
});

// WebSocket connection handling
wss.on('connection', (ws) => {
  console.log('WebSocket client connected');

  // Send random events during combat
  const eventInterval = setInterval(() => {
    if (ws.readyState === WebSocket.OPEN) {
      // Random chance for events (30% chance)
      if (Math.random() < 0.3) {
        const eventType = Math.random() < 0.5 ? 'strength' : 'stamina';
        const boost = Math.floor(Math.random() * 3) + 1; // 1-3 boost
        
        ws.send(JSON.stringify({
          type: 'randomEvent',
          event: eventType,
          boost: boost,
          message: `Cudowny wzrost ${eventType === 'strength' ? 'siły' : 'wytrzymałości'} przeciwnika o ${boost}!`,
        }));
      }
    }
  }, 3000); // Check every 3 seconds

  ws.on('close', () => {
    console.log('WebSocket client disconnected');
    clearInterval(eventInterval);
  });

  ws.on('error', (error) => {
    console.error('WebSocket error:', error);
    clearInterval(eventInterval);
  });
});

// Start server (both HTTP and WebSocket on same port)
server.listen(PORT, '0.0.0.0', () => {
  console.log('='.repeat(50));
  console.log('Server started successfully!');
  console.log(`HTTP Server running on http://localhost:${PORT}`);
  console.log(`WebSocket Server running on ws://localhost:${PORT}`);
  console.log(`For Android emulator, use: http://10.0.2.2:${PORT}`);
  console.log('='.repeat(50));
  console.log('Waiting for connections...\n');
});

