import jwt from 'jsonwebtoken';
import 'dotenv/config';
import express from 'express';
import http from 'http';
import cors from 'cors';
import { Server } from 'socket.io';

import authRoutes from './routes/auth.js';
import meRoutes from './routes/me.js';
import chatRoutes from './routes/chats.js';
import notificationRoutes from './routes/notifications.js';
import messageRoutes from './routes/messages.js';
import groupRoutes from './routes/groups.js';
import contactRoutes from './routes/contacts.js';
import userRoutes from './routes/users.js';
import { query } from './config/database.js';

const app = express();
const server = http.createServer(app);

app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
  res.json({
    app: 'Blaze Devs Messenger',
    version: '0.1.0',
    status: 'online'
  });
});

app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'Blaze Devs Messenger API is working'
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/auth/me', meRoutes);
app.use('/api/chats', chatRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/groups', groupRoutes);
app.use('/api/contacts', contactRoutes);
app.use('/api/users', userRoutes);

const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }


});

app.set('io', io);

io.on('connection', async (socket) => {
  console.log(`🟢 ${socket.username} connected: ${socket.id}`);

  // Put user into their private room
  socket.join(`user:${socket.userId}`);

  // Mark user online
  await query(
    `UPDATE "User"
     SET "isOnline" = true,
         "lastSeen" = CURRENT_TIMESTAMP,
         "updatedAt" = CURRENT_TIMESTAMP
     WHERE id = $1`,
    [socket.userId]
  );

  // Join a private chat room
  socket.on('chat:join', async ({ chatId }) => {
    if (!chatId) return;

    try {
      const member = await query(
        `SELECT id
         FROM "ChatMember"
         WHERE "chatId" = $1
           AND "userId" = $2
         LIMIT 1`,
        [chatId, socket.userId]
      );

      if (member.rows.length) {
        socket.join(`chat:${chatId}`);
        console.log(`💬 ${socket.username} joined chat:${chatId}`);
      }
    } catch (error) {
      console.error('CHAT JOIN ERROR:', error);
    }
  });

  // Mark messages as read
  socket.on('message:read', async ({ chatId }) => {
    if (!chatId) return;

    try {
      await query(
        `UPDATE "Message"
         SET "readAt" = CURRENT_TIMESTAMP,
             "deliveredAt" = COALESCE("deliveredAt", CURRENT_TIMESTAMP),
             "updatedAt" = CURRENT_TIMESTAMP
         WHERE "chatId" = $1
           AND "senderId" <> $2
           AND "readAt" IS NULL`,
        [chatId, socket.userId]
      );

      io.to(`chat:${chatId}`).emit('message:read', {
        chatId,
        userId: socket.userId
      });
    } catch (error) {
      console.error('MESSAGE READ ERROR:', error);
    }
  });

  // Send message
  socket.on('message:send', async (data, callback) => {
    try {
      const {
        chatId,
        content,
        type = 'TEXT'
      } = data || {};

      if (!chatId || !content?.trim()) {
        return callback?.({
          success: false,
          message: 'chatId and content are required'
        });
      }

      // Verify sender belongs to chat
      const membership = await query(
        `SELECT id
         FROM "ChatMember"
         WHERE "chatId" = $1
           AND "userId" = $2
         LIMIT 1`,
        [chatId, socket.userId]
      );

      if (membership.rows.length === 0) {
        return callback?.({
          success: false,
          message: 'You are not a member of this chat'
        });
      }

      // Save message
      const result = await query(
        `INSERT INTO "Message"
         ("chatId", "senderId", content, type)
         VALUES ($1, $2, $3, $4)
         RETURNING
           id,
           "chatId",
           "senderId",
           content,
           type,
           "createdAt",
           "deliveredAt",
           "readAt"`,
        [
          chatId,
          socket.userId,
          content.trim(),
          type
        ]
      );

      const message = result.rows[0];

      // Get all members
      const members = await query(
        `SELECT "userId"
         FROM "ChatMember"
         WHERE "chatId" = $1`,
        [chatId]
      );

      // Mark as delivered when recipients are connected.
      const recipients = members.rows.filter(
        member => String(member.userId) !== String(socket.userId)
      );

      if (recipients.length > 0) {
        await query(
          `UPDATE "Message"
           SET "deliveredAt" = CURRENT_TIMESTAMP,
               "updatedAt" = CURRENT_TIMESTAMP
           WHERE id = $1`,
          [message.id]
        );

        message.deliveredAt = new Date();

        // Send once through the chat room.
        io.to(`chat:${chatId}`).emit(
          'message:new',
          message
        );
      } else {
        io.to(`user:${socket.userId}`).emit(
          'message:new',
          message
        );
      }

      callback?.({
        success: true,
        message
      });

    } catch (error) {
      console.error('MESSAGE SEND ERROR:', error);

      callback?.({
        success: false,
        message: 'Failed to send message'
      });
    }
  });

  // Typing indicator
  socket.on('typing:start', ({ chatId }) => {
    socket.to(`chat:${chatId}`).emit('typing:start', {
      userId: socket.userId,
      username: socket.username,
      chatId
    });
  });

  socket.on('typing:stop', ({ chatId }) => {
    socket.to(`chat:${chatId}`).emit('typing:stop', {
      userId: socket.userId,
      chatId
    });
  });

  socket.on('disconnect', async () => {
    console.log(`🔴 ${socket.username} disconnected`);

    await query(
      `UPDATE "User"
       SET "isOnline" = false,
           "lastSeen" = CURRENT_TIMESTAMP,
           "updatedAt" = CURRENT_TIMESTAMP
       WHERE id = $1`,
      [socket.userId]
    );
  });
});

const PORT = process.env.PORT || 5000;

server.listen(PORT, '0.0.0.0', () => {
  console.log(`🔥 Blaze Devs Messenger running on port ${PORT}`);
  console.log(`🌐 HTTP: http://127.0.0.1:${PORT}`);
  console.log(`⚡ Socket.IO: enabled`);
});
