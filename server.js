
const WebSocket = require("ws");
const http = require("http");

const server = http.createServer((req, res) => {
  res.writeHead(200, {
    "content-type": "text/plain; charset=utf-8"
  });
  res.end("FC ŽELEZO 27 multiplayer server běží.");
});

const wss = new WebSocket.Server({ server });
const rooms = new Map();

const randCode = () =>
  String(Math.floor(100000 + Math.random() * 900000));

function fresh() {
  return {
    score: [0, 0],
    ball: { x: 380, y: 220, vx: 0, vy: 0 },
    players: [
      { x: 170, y: 220 },
      { x: 590, y: 220 }
    ],
    inputs: [{}, {}]
  };
}

function send(ws, obj) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(obj));
  }
}

function snapshot(room) {
  return {
    score: room.state.score,
    ball: room.state.ball,
    players: room.state.players,
    connected: room.clients.map(Boolean)
  };
}

function broadcast(room, obj) {
  room.clients.forEach(c => send(c, obj));
}

function leave(ws) {
  const room = ws.room;
  if (!room) return;

  room.clients[ws.slot] = null;
  ws.room = null;

  broadcast(room, { type: "opponent-left" });

  if (!room.clients[0] && !room.clients[1]) {
    rooms.delete(room.code);
  }
}

wss.on("connection", ws => {
  ws.on("message", raw => {
    let m;

    try {
      m = JSON.parse(raw);
    } catch {
      return;
    }

    if (m.type === "create") {
      let code;

      do {
        code = randCode();
      } while (rooms.has(code));

      const room = {
        code,
        clients: [ws, null],
        state: fresh()
      };

      rooms.set(code, room);
      ws.room = room;
      ws.slot = 0;

      send(ws, {
        type: "created",
        code,
        slot: 0,
        message: "Místnost vytvořena!",
        state: snapshot(room)
      });

      return;
    }

    if (m.type === "join") {
      const room = rooms.get(String(m.code || ""));

      if (!room) {
        send(ws, {
          type: "error",
          message: "Místnost s tímto kódem neexistuje."
        });
        return;
      }

      if (room.clients[1]) {
        send(ws, {
          type: "error",
          message: "Místnost už je plná."
        });
        return;
      }

      room.clients[1] = ws;
      ws.room = room;
      ws.slot = 1;

      send(ws, {
        type: "joined",
        code: room.code,
        slot: 1,
        message: "Připojeno!",
        state: snapshot(room)
      });

      broadcast(room, {
        type: "state",
        state: snapshot(room)
      });

      return;
    }

    if (m.type === "leave") {
      leave(ws);
      return;
    }

    if (!ws.room) return;

    if (m.type === "input") {
      ws.room.state.inputs[ws.slot] = m.keys || {};
    }

    if (m.type === "shoot") {
      const room = ws.room;
      const player = room.state.players[ws.slot];
      const ball = room.state.ball;

      const dx = ball.x - player.x;
      const dy = ball.y - player.y;
      const distance = Math.hypot(dx, dy);

      if (distance < 75) {
        const d = Math.max(1, distance);
        ball.vx = (dx / d) * 10;
        ball.vy = (dy / d) * 10;
      }
    }
  });

  ws.on("close", () => leave(ws));
});

setInterval(() => {
  for (const room of rooms.values()) {
    const state = room.state;

    state.players.forEach((p, i) => {
      const keys = state.inputs[i] || {};
      const speed = 4;

      if (keys.up) p.y -= speed;
      if (keys.down) p.y += speed;
      if (keys.left) p.x -= speed;
      if (keys.right) p.x += speed;

      p.x = Math.max(25, Math.min(735, p.x));
      p.y = Math.max(25, Math.min(415, p.y));
    });

    const ball = state.ball;

    ball.x += ball.vx;
    ball.y += ball.vy;

    ball.vx *= 0.985;
    ball.vy *= 0.985;

    if (ball.y < 20 || ball.y > 420) {
      ball.vy *= -0.8;
    }

    if (ball.x < 12 || ball.x > 748) {
      if (ball.y > 145 && ball.y < 295) {
        state.score[ball.x < 12 ? 1 : 0]++;
        state.ball = {
          x: 380,
          y: 220,
          vx: 0,
          vy: 0
        };
      } else {
        ball.vx *= -0.8;
      }
    }

    broadcast(room, {
      type: "state",
      state: snapshot(room)
    });
  }
}, 50);

const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
  console.log(
    "FC ŽELEZO 27 server běží na portu " + PORT
  );
});
