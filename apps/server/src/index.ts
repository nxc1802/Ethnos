import express from 'express';
import http from 'http';
import cors from 'cors';
import { Server } from 'socket.io';
import { RoomManager } from './RoomManager';
import { SocketHandlers } from './SocketHandlers';

const PORT = parseInt(process.env.PORT || '3001', 10);

// ============================================================
// Express + Socket.io Setup
// ============================================================

const app: express.Express = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);

const io = new Server(server, {
    cors: {
        origin: process.env.CLIENT_URL || 'http://localhost:3000',
        methods: ['GET', 'POST'],
    },
    pingTimeout: 30000,
    pingInterval: 10000,
});

// ============================================================
// Managers
// ============================================================

const roomManager = new RoomManager();
const socketHandlers = new SocketHandlers(io, roomManager);

// ============================================================
// REST Endpoints
// ============================================================

app.get('/health', (_req, res) => {
    const stats = socketHandlers.getStats();
    res.json({
        status: 'ok',
        uptime: process.uptime(),
        ...stats,
    });
});

app.get('/api/rooms', (_req, res) => {
    const rooms = roomManager.listRooms();
    res.json({ rooms });
});

// ============================================================
// WebSocket
// ============================================================

io.on('connection', (socket) => {
    socketHandlers.handleConnection(socket);
});

// ============================================================
// Start Server
// ============================================================

server.listen(PORT, () => {
    console.log('');
    console.log('  ╔═══════════════════════════════════════╗');
    console.log('  ║     ⚔️  ETHNOS ONLINE — Server  ⚔️      ║');
    console.log(`  ║     Port: ${String(PORT).padEnd(28)}║`);
    console.log('  ╚═══════════════════════════════════════╝');
    console.log('');
});

export { app, server, io };
