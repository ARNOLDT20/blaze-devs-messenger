import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { query } from '../config/database.js';

const router = express.Router();

function createToken(user) {
  return jwt.sign(
    {
      userId: user.id,
      username: user.username
    },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
}

router.post('/register', async (req, res) => {
  try {
    const {
      username,
      password,
      phone,
      email,
      displayName
    } = req.body;

    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: 'Username and password are required'
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must contain at least 6 characters'
      });
    }

    const existing = await query(
      `SELECT id FROM "User"
       WHERE username = $1
          OR ($2::text IS NOT NULL AND phone = $2)
          OR ($3::text IS NOT NULL AND email = $3)
       LIMIT 1`,
      [username, phone || null, email || null]
    );

    if (existing.rows.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'Username, phone or email already exists'
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const result = await query(
      `INSERT INTO "User"
       (username, phone, email, "passwordHash", "displayName")
       VALUES ($1, $2, $3, $4, $5)
       RETURNING
         id,
         username,
         phone,
         email,
         "displayName",
         "avatarUrl",
         "createdAt"`,
      [
        username,
        phone || null,
        email || null,
        passwordHash,
        displayName || username
      ]
    );

    const user = result.rows[0];

    const token = createToken(user);

    res.status(201).json({
      success: true,
      message: 'Account created successfully',
      token,
      user
    });

  } catch (error) {
    console.error('REGISTER ERROR:', error);

    res.status(500).json({
      success: false,
      message: 'Registration failed'
    });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: 'Username and password are required'
      });
    }

    const result = await query(
      `SELECT *
       FROM "User"
       WHERE username = $1
       LIMIT 1`,
      [username]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Invalid username or password'
      });
    }

    const user = result.rows[0];

    const validPassword = await bcrypt.compare(
      password,
      user.passwordHash
    );

    if (!validPassword) {
      return res.status(401).json({
        success: false,
        message: 'Invalid username or password'
      });
    }

    await query(
      `UPDATE "User"
       SET "isOnline" = true,
           "lastSeen" = CURRENT_TIMESTAMP,
           "updatedAt" = CURRENT_TIMESTAMP
       WHERE id = $1`,
      [user.id]
    );

    const token = createToken(user);

    res.json({
      success: true,
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        username: user.username,
        phone: user.phone,
        email: user.email,
        displayName: user.displayName,
        avatarUrl: user.avatarUrl
      }
    });

  } catch (error) {
    console.error('LOGIN ERROR:', error);

    res.status(500).json({
      success: false,
      message: 'Login failed'
    });
  }
});

export default router;
