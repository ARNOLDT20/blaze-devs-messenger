import express from 'express';
import jwt from 'jsonwebtoken';
import { query } from '../config/database.js';

const router = express.Router();

function auth(req, res, next) {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) throw new Error();

    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ success: false, message: 'Authentication required' });
  }
}

// Search users
router.get('/search', auth, async (req, res) => {
  try {
    const q = String(req.query.q || '').trim();

    if (!q) {
      return res.json({ success: true, users: [] });
    }

    const result = await query(
      `SELECT id, username, phone, "displayName", "avatarUrl", "about", "isOnline", "lastSeen"
       FROM "User"
       WHERE id <> $1
       AND (
         username ILIKE $2
         OR "displayName" ILIKE $2
         OR phone ILIKE $2
       )
       ORDER BY "isOnline" DESC, username
       LIMIT 30`,
      [req.user.userId, `%${q}%`]
    );

    res.json({ success: true, users: result.rows });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'User search failed' });
  }
});

// Get user
router.get('/:id', auth, async (req, res) => {
  try {
    const result = await query(
      `SELECT id, username, phone, "displayName", "avatarUrl", "about", "isOnline", "lastSeen"
       FROM "User"
       WHERE id = $1`,
      [req.params.id]
    );

    if (!result.rows.length) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    res.json({ success: true, user: result.rows[0] });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to get user' });
  }
});

export default router;
