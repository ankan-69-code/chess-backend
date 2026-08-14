const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
app.use(cors());

const server = http.createServer(app);
const io = new Server(server, {
    cors: { origin: "*" }
});

const games = {};

io.on('connection', (socket) => {
    console.log('User connected:', socket.id);

    socket.on('join_game', (gameId, playerName) => {
        socket.join(gameId);
        
        if (!games[gameId]) {
            games[gameId] = { players: {} };
        }

        const room = games[gameId];
        const playerKeys = Object.keys(room.players);

        let assignedColor = 'w';
        if (playerKeys.length === 1) {
            assignedColor = 'b';
        } else if (playerKeys.length >= 2) {
            socket.emit('game_full');
            return;
        }

        room.players[socket.id] = { color: assignedColor, name: playerName };
        socket.emit('assigned_color', assignedColor);

        if (Object.keys(room.players).length === 2) {
            io.to(gameId).emit('game_start', 'Both players connected. Game on!');
        } else {
            socket.emit('waiting', 'Waiting for opponent to join...');
        }
    });

    socket.on('make_move', (data) => {
        socket.to(data.gameId).emit('opponent_moved', data.move);
    });

    socket.on('send_chat', (data) => {
        socket.to(data.gameId).emit('receive_chat', data.message);
    });

    socket.on('send_event', (data) => {
        socket.to(data.gameId).emit(data.event);
    });

    socket.on('disconnect', () => {
        console.log('User disconnected:', socket.id);
    });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});