import express from "express";
import { createServer } from "node:http";
import { Server } from "socket.io";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer);

app.use(express.static(path.join(__dirname, "../public")));

const players = new Map();

io.on("connection", (socket) => {
  players.set(socket.id, {
    id: socket.id,
    name: `Explorer-${socket.id.slice(0, 4)}`,
    x: 0,
    y: 0.9,
    z: 0,
    rotation: 0
  });

  socket.emit("world:players", [...players.values()]);
  socket.broadcast.emit("player:joined", players.get(socket.id));

  socket.on("player:move", (state) => {
    const player = players.get(socket.id);
    if (!player || !state) return;
    const x = Number(state.x);
    const y = Number(state.y);
    const z = Number(state.z);
    const rotation = Number(state.rotation);
    if (![x, y, z, rotation].every(Number.isFinite)) return;
    // Keep client updates within a reasonable island boundary.
    player.x = Math.max(-90, Math.min(90, x));
    player.y = Math.max(0, Math.min(20, y));
    player.z = Math.max(-90, Math.min(90, z));
    player.rotation = rotation;
    socket.broadcast.emit("player:moved", player);
  });

  socket.on("disconnect", () => {
    players.delete(socket.id);
    io.emit("player:left", socket.id);
  });
});

const port = process.env.PORT || 3000;
httpServer.listen(port, () => {
  console.log(`WILDERNESS 2.0 server running at http://localhost:${port}`);
});