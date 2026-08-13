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

// Create group
router.post('/', auth, async (req, res) => {
  try {
    const { name, description, memberIds = [] } = req.body;

    if (!name?.trim()) {
      return res.status(400).json({ success: false, message: 'Group name is required' });
    }

    const group = await query(
      `INSERT INTO "Group" (name, description, "createdBy")
       VALUES ($1, $2, $3)
       RETURNING *`,
      [name.trim(), description || null, req.user.userId]
    );

    const groupId = group.rows[0].id;

    const members = [...new Set([req.user.userId, ...memberIds])];

    for (const userId of members) {
      await query(
        `INSERT INTO "GroupMember" ("groupId", "userId", role)
         VALUES ($1, $2, $3)
         ON CONFLICT ("groupId", "userId") DO NOTHING`,
        [groupId, userId, userId === req.user.userId ? 'ADMIN' : 'MEMBER']
      );
    }

    res.status(201).json({
      success: true,
      group: group.rows[0],
      members
    });
  } catch (error) {
    console.error('GROUP CREATE ERROR:', error);
    res.status(500).json({ success: false, message: 'Failed to create group' });
  }
});

// List groups
router.get('/', auth, async (req, res) => {
  const result = await query(
    `SELECT g.*, gm.role
     FROM "Group" g
     JOIN "GroupMember" gm ON gm."groupId" = g.id
     WHERE gm."userId" = $1
     ORDER BY g."updatedAt" DESC`,
    [req.user.userId]
  );

  res.json({ success: true, groups: result.rows });
});

// Add member
router.post('/:groupId/members', auth, async (req, res) => {
  try {
    const { userId } = req.body;

    const admin = await query(
      `SELECT role FROM "GroupMember"
       WHERE "groupId" = $1 AND "userId" = $2`,
      [req.params.groupId, req.user.userId]
    );

    if (!admin.rows.length || admin.rows[0].role !== 'ADMIN') {
      return res.status(403).json({ success: false, message: 'Admin permission required' });
    }

    await query(
      `INSERT INTO "GroupMember" ("groupId", "userId")
       VALUES ($1, $2)
       ON CONFLICT DO NOTHING`,
      [req.params.groupId, userId]
    );

    res.json({ success: true });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to add member' });
  }
});

export default router;
