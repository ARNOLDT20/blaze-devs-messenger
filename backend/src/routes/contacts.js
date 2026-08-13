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

router.get('/', auth, async (req, res) => {
  const result = await query(
    `SELECT c.id, c.nickname, u.id AS "userId",
            u.username, u.phone, u."displayName",
            u."avatarUrl", u."isOnline", u."lastSeen"
     FROM "Contact" c
     JOIN "User" u ON u.id = c."contactUserId"
     WHERE c."userId" = $1
     ORDER BY u."displayName"`,
    [req.user.userId]
  );

  res.json({ success: true, contacts: result.rows });
});

router.post('/', auth, async (req, res) => {
  try {
    const { userId, nickname } = req.body;

    if (!userId) {
      return res.status(400).json({ success: false, message: 'userId is required' });
    }

    const result = await query(
      `INSERT INTO "Contact" ("userId", "contactUserId", nickname)
       VALUES ($1, $2, $3)
       ON CONFLICT ("userId", "contactUserId")
       DO UPDATE SET nickname = EXCLUDED.nickname
       RETURNING *`,
      [req.user.userId, userId, nickname || null]
    );

    res.status(201).json({ success: true, contact: result.rows[0] });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to save contact' });
  }
});

router.delete('/:userId', auth, async (req, res) => {
  await query(
    `DELETE FROM "Contact"
     WHERE "userId" = $1 AND "contactUserId" = $2`,
    [req.user.userId, req.params.userId]
  );

  res.json({ success: true });
});

export default router;
