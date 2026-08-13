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
    `SELECT *
     FROM "Notification"
     WHERE "userId" = $1
     ORDER BY "createdAt" DESC
     LIMIT 50`,
    [req.user.userId]
  );

  res.json({ success: true, notifications: result.rows });
});

router.put('/read-all', auth, async (req, res) => {
  await query(
    `UPDATE "Notification"
     SET "isRead" = true
     WHERE "userId" = $1`,
    [req.user.userId]
  );

  res.json({ success: true });
});

export default router;
