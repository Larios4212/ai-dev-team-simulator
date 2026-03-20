import { io, Socket } from 'socket.io-client';

const SERVER_URL = 'http://localhost:3001';

export const socket: Socket = io(SERVER_URL, {
  autoConnect: true,
  reconnection: true,
  reconnectionDelay: 1000,
});

socket.on('connect', () => {
  console.log('[Socket] Connected:', socket.id);
});

socket.on('disconnect', () => {
  console.log('[Socket] Disconnected');
});

socket.on('connect_error', (err) => {
  console.error('[Socket] Connection error:', err.message);
});
