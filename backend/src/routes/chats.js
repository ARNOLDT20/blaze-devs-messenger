import express from 'express';
import jwt from 'jsonwebtoken';
import { query } from '../config/database.js';

const router = express.Router();

function auth(req, res, next) {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
    }

    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({
      success: false,
      message: 'Invalid or expired token'
    });
  }
}

/*
 * GET USER CHAT LIST
 */
router.get('/list', auth, async (req, res) => {
  try {
    const userId = req.user.userId;

    const result = await query(
      `SELECT
          c.id AS "chatId",
          u.id AS "userId",
          u.username,
          u."displayName",
          u."avatarUrl",
          u."isOnline",
          u."lastSeen",
          m.content AS "lastMessage",
          m.type AS "lastMessageType",
          m."createdAt" AS "lastMessageAt",
          (
            SELECT COUNT(*)
            FROM "Message" unread
            WHERE unread."chatId" = c.id
              AND unread."senderId" <> $1
              AND unread."readAt" IS NULL
          ) AS "unreadCount"
       FROM "Chat" c
       JOIN "ChatMember" me
         ON me."chatId" = c.id
        AND me."userId" = $1
       JOIN "ChatMember" other
         ON other."chatId" = c.id
        AND other."userId" <> $1
       JOIN "User" u
         ON u.id = other."userId"
       LEFT JOIN LATERAL (
         SELECT *
         FROM "Message"
         WHERE "chatId" = c.id
         ORDER BY "createdAt" DESC
         LIMIT 1
       ) m ON true
       ORDER BY m."createdAt" DESC NULLS LAST`,
      [userId]
    );

    res.json({
      success: true,
      chats: result.rows
    });
  } catch (error) {
    console.error('CHAT LIST:', error);

    res.status(500).json({
      success: false,
      message: 'Failed to load chats'
    });
  }
});

/*
 * GET OR CREATE PRIVATE CHAT
 */
router.post('/private', auth, async (req, res) => {
  try {
    const me = req.user.userId;
    const other = req.body.userId;

    if (!other) {
      return res.status(400).json({
        success: false,
        message: 'userId is required'
      });
    }

    if (String(me) === String(other)) {
      return res.status(400).json({
        success: false,
        message: 'You cannot chat with yourself'
      });
    }

    const existing = await query(
      `SELECT c.id
       FROM "Chat" c
       JOIN "ChatMember" a ON a."chatId" = c.id
       JOIN "ChatMember" b ON b."chatId" = c.id
       WHERE a."userId" = $1
         AND b."userId" = $2
       LIMIT 1`,
      [me, other]
    );

    if (existing.rows.length) {
      return res.json({
        success: true,
        chat: {
          id: existing.rows[0].id
        },
        created: false
      });
    }

    const newChat = await query(
      `INSERT INTO "Chat" DEFAULT VALUES
       RETURNING id`,
      []
    );

    const chatId = newChat.rows[0].id;

    await query(
      `INSERT INTO "ChatMember" ("chatId", "userId")
       VALUES ($1, $2), ($1, $3)`,
      [chatId, me, other]
    );

    res.status(201).json({
      success: true,
      chat: {
        id: chatId
      },
      created: true
    });
  } catch (error) {
    console.error('PRIVATE CHAT:', error);

    res.status(500).json({
      success: false,
      message: 'Failed to create conversation'
    });
  }
});

/*
 * GET CONVERSATION
 */
router.get('/user/:userId/messages', auth, async (req, res) => {
  try {
    const me = req.user.userId;
    const other = req.params.userId;

    const chat = await query(
      `SELECT c.id
       FROM "Chat" c
       JOIN "ChatMember" cm1 ON cm1."chatId" = c.id
       JOIN "ChatMember" cm2 ON cm2."chatId" = c.id
       WHERE cm1."userId" = $1
         AND cm2."userId" = $2
       LIMIT 1`,
      [me, other]
    );

    if (!chat.rows.length) {
      return res.json({
        success: true,
        chat: null,
        messages: []
      });
    }

    const messages = await query(
      `SELECT
          m.id,
          m."chatId",
          m."senderId",
          m.content,
          m."createdAt",
          m."editedAt",
          m."deletedAt",
          m."isForwarded",
          u.username,
          u."displayName",
          u."avatarUrl"
       FROM "Message" m
       JOIN "User" u ON u.id = m."senderId"
       WHERE m."chatId" = $1
       ORDER BY m."createdAt" ASC
       LIMIT 500`,
      [chat.rows[0].id]
    );

    res.json({
      success: true,
      chat: chat.rows[0],
      messages: messages.rows
    });
  } catch (error) {
    console.error('LOAD MESSAGES:', error);

    res.status(500).json({
      success: false,
      message: 'Failed to load messages'
    });
  }
});

/*
 * SEND MESSAGE
 */
router.post('/messages', auth, async (req, res) => {
  try {
    const senderId = req.user.userId;
    const { receiverId, content } = req.body;

    if (!receiverId || !content?.trim()) {
      return res.status(400).json({
        success: false,
        message: 'receiverId and content are required'
      });
    }

    if (String(senderId) === String(receiverId)) {
      return res.status(400).json({
        success: false,
        message: 'You cannot message yourself'
      });
    }

    const receiver = await query(
      `SELECT id FROM "User" WHERE id = $1`,
      [receiverId]
    );

    if (!receiver.rows.length) {
      return res.status(404).json({
        success: false,
        message: 'Recipient not found'
      });
    }

    /*
     * Find an existing private chat.
     */
    let chat = await query(
      `SELECT c.id
       FROM "Chat" c
       JOIN "ChatMember" cm1 ON cm1."chatId" = c.id
       JOIN "ChatMember" cm2 ON cm2."chatId" = c.id
       WHERE cm1."userId" = $1
         AND cm2."userId" = $2
       LIMIT 1`,
      [senderId, receiverId]
    );

    /*
     * Create chat if necessary.
     */
    if (!chat.rows.length) {
      const newChat = await query(
        `INSERT INTO "Chat" DEFAULT VALUES
         RETURNING id`,
        []
      );

      const chatId = newChat.rows[0].id;

      await query(
        `INSERT INTO "ChatMember" ("chatId", "userId")
         VALUES ($1, $2), ($1, $3)`,
        [chatId, senderId, receiverId]
      );

      chat = {
        rows: [{ id: chatId }]
      };
    }

    const chatId = chat.rows[0].id;

    /*
     * Save message.
     */
    const result = await query(
      `INSERT INTO "Message"
        ("chatId", "senderId", content)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [chatId, senderId, content.trim()]
    );

    const message = result.rows[0];

    /*
     * Get sender information for the realtime event.
     */
    const sender = await query(
      `SELECT id, username, "displayName", "avatarUrl"
       FROM "User"
       WHERE id = $1`,
      [senderId]
    );

    const fullMessage = {
      ...message,
      username: sender.rows[0]?.username,
      displayName: sender.rows[0]?.displayName,
      avatarUrl: sender.rows[0]?.avatarUrl
    };

    /*
     * Socket.IO is attached to Express server.
     */
    const io = req.app.get('io');

    if (io) {
      io.to(`user:${receiverId}`).emit(
        'message:new',
        fullMessage
      );

      io.to(`user:${senderId}`).emit(
        'message:new',
        fullMessage
      );
    }

    res.status(201).json({
      success: true,
      message: fullMessage,
      chatId
    });
  } catch (error) {
    console.error('SEND MESSAGE:', error);

    res.status(500).json({
      success: false,
      message: 'Failed to send message'
    });
  }
});

/*
 * Mark message as read
 */
router.post('/messages/:messageId/read', auth, async (req, res) => {
  try {
    const result = await query(
      `INSERT INTO "MessageRead"
        ("messageId", "userId")
       VALUES ($1, $2)
       ON CONFLICT ("messageId", "userId")
       DO UPDATE SET "readAt" = CURRENT_TIMESTAMP
       RETURNING *`,
      [req.params.messageId, req.user.userId]
    );

    res.json({
      success: true,
      read: result.rows[0]
    });
  } catch (error) {
    console.error('READ MESSAGE:', error);

    res.status(500).json({
      success: false,
      message: 'Failed to mark message as read'
    });
  }
});

export default router;

    
// GET current user's conversations
router.get('/mine', auth, async (req, res) => {
  try {
    const result = await query(`
      SELECT
        c.id AS "chatId",
        c."createdAt",
        u.id AS "userId",
        u.username,
        u."displayName",
        u."profilePhoto",
        u."isOnline",
        u."lastSeen",

        lm.id AS "messageId",
        lm.content AS "lastMessage",
        lm.type AS "lastMessageType",
        lm."senderId" AS "lastMessageSenderId",
        lm."createdAt" AS "lastMessageAt",

        (
          SELECT COUNT(*)
          FROM "Message" unread
          WHERE unread."chatId" = c.id
            AND unread."senderId" <> $1
            AND unread."readAt" IS NULL
        )::int AS "unreadCount"

      FROM "Chat" c

      JOIN "ChatMember" me
        ON me."chatId" = c.id
       AND me."userId" = $1

      JOIN "ChatMember" other
        ON other."chatId" = c.id
       AND other."userId" <> $1

      JOIN "User" u
        ON u.id = other."userId"

      LEFT JOIN LATERAL (
        SELECT *
        FROM "Message" m
        WHERE m."chatId" = c.id
        ORDER BY m."createdAt" DESC
        LIMIT 1
      ) lm ON true

      ORDER BY COALESCE(lm."createdAt", c."createdAt") DESC
    `, [req.user.id]);

    res.json({
      success: true,
      chats: result.rows
    });

  } catch (error) {
    console.error('CHAT LIST ERROR:', error);

    res.status(500).json({
      success: false,
      message: 'Failed to load conversations'
    });
  }
});


// Search users for starting a conversation
router.get('/users/search', auth, async (req, res) => {
  try {
    const q = String(req.query.q || '').trim();

    if (q.length < 2) {
      return res.json({ success: true, users: [] });
    }

    const result = await query(`
      SELECT
        id,
        username,
        "displayName",
        "profilePhoto",
        "isOnline",
        "lastSeen"
      FROM "User"
      WHERE id <> $1
        AND (
          username ILIKE $2
          OR "displayName" ILIKE $2
        )
      ORDER BY "displayName", username
      LIMIT 30
    `, [req.user.id, `%${q}%`]);

    res.json({
      success: true,
      users: result.rows
    });
  } catch (error) {
    console.error('USER SEARCH ERROR:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to search users'
    });
  }
});

// Create or get private chat

