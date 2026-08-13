import express from 'express';
import jwt from 'jsonwebtoken';
import { query } from '../config/database.js';

const router = express.Router();

function auth(req, res, next) {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ success: false, message: 'Authentication required' });
  }
}

// Edit message
router.put('/:id', auth, async (req, res) => {
  const { content } = req.body;

  if (!content?.trim()) {
    return res.status(400).json({ success: false, message: 'Content is required' });
  }

  const result = await query(
    `UPDATE "Message"
     SET content = $1, "editedAt" = CURRENT_TIMESTAMP
     WHERE id = $2 AND "senderId" = $3 AND "deletedAt" IS NULL
     RETURNING *`,
    [content.trim(), req.params.id, req.user.userId]
  );

  if (!result.rows.length) {
    return res.status(404).json({ success: false, message: 'Message not found' });
  }

  res.json({ success: true, message: result.rows[0] });
});

// Delete message
router.delete('/:id', auth, async (req, res) => {
  const result = await query(
    `UPDATE "Message"
     SET content = 'This message was deleted',
         "deletedAt" = CURRENT_TIMESTAMP
     WHERE id = $1 AND "senderId" = $2
     RETURNING *`,
    [req.params.id, req.user.userId]
  );

  if (!result.rows.length) {
    return res.status(404).json({ success: false, message: 'Message not found' });
  }

  res.json({ success: true, message: result.rows[0] });
});

// React
router.post('/:id/reactions', auth, async (req, res) => {
  const { emoji } = req.body;

  if (!emoji) {
    return res.status(400).json({ success: false, message: 'emoji is required' });
  }

  const result = await query(
    `INSERT INTO "MessageReaction" ("messageId", "userId", emoji)
     VALUES ($1, $2, $3)
     ON CONFLICT ("messageId", "userId")
     DO UPDATE SET emoji = EXCLUDED.emoji
     RETURNING *`,
    [req.params.id, req.user.userId, emoji]
  );

  res.json({ success: true, reaction: result.rows[0] });
});

// Remove reaction
router.delete('/:id/reactions', auth, async (req, res) => {
  await query(
    `DELETE FROM "MessageReaction"
     WHERE "messageId" = $1 AND "userId" = $2`,
    [req.params.id, req.user.userId]
  );

  res.json({ success: true });
});

export default router;
