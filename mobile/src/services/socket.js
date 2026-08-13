import { io } from 'socket.io-client';

const SOCKET_URL = 'https://blaze-devs-messenger-api.onrender.com';

let socket = null;

export function connectSocket(token) {
  if (socket) {
    socket.auth = { token };

    if (!socket.connected) {
      socket.connect();
    }

    return socket;
  }

  socket = io(SOCKET_URL, {
    transports: ['websocket'],
    auth: {
      token
    },
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000
  });

  socket.on('connect', () => {
    console.log('🔥 Blaze Socket connected:', socket.id);
  });

  socket.on('disconnect', (reason) => {
    console.log('🔌 Blaze Socket disconnected:', reason);
  });

  socket.on('connect_error', (error) => {
    console.log('❌ Socket error:', error.message);
  });

  return socket;
}

export function getSocket() {
  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
