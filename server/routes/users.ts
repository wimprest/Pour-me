import express from 'express';
import bcrypt from 'bcryptjs';
import { prisma } from '../index.js';
import { requireAdmin, requireSelfOrAdmin } from '../auth.js';

const router = express.Router();

const PUBLIC_USER_FIELDS = {
  id: true,
  username: true,
  email: true,
  isAdmin: true,
  createdAt: true,
} as const;

// List all accounts (admin only)
router.get('/', requireAdmin, async (_req, res) => {
  try {
    const users = await prisma.user.findMany({
      select: PUBLIC_USER_FIELDS,
      orderBy: { createdAt: 'asc' },
    });
    res.json(users);
  } catch {
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// Get user by ID (self or admin)
router.get('/:id', requireSelfOrAdmin('id'), async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.params.id },
      select: PUBLIC_USER_FIELDS,
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(user);
  } catch {
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

// Create an account for a friend (admin only)
router.post('/', requireAdmin, async (req, res) => {
  try {
    const { username, email, password, isAdmin } = req.body;

    if (!username || !password || password.length < 8) {
      return res
        .status(400)
        .json({ error: 'Username and a password of at least 8 characters are required' });
    }

    const user = await prisma.user.create({
      data: {
        username,
        email: email || null,
        passwordHash: await bcrypt.hash(password, 10),
        isAdmin: Boolean(isAdmin),
      },
      select: PUBLIC_USER_FIELDS,
    });

    res.status(201).json(user);
  } catch (error: any) {
    if (error.code === 'P2002') {
      res.status(400).json({ error: 'Username or email already exists' });
    } else {
      res.status(500).json({ error: 'Failed to create user' });
    }
  }
});

// Update account details (admin only; password changes go through /api/auth/password)
router.put('/:id', requireAdmin, async (req, res) => {
  try {
    const { username, email } = req.body;

    const user = await prisma.user.update({
      where: { id: req.params.id },
      data: { username, email },
      select: PUBLIC_USER_FIELDS,
    });

    res.json(user);
  } catch (error: any) {
    if (error.code === 'P2025') {
      res.status(404).json({ error: 'User not found' });
    } else if (error.code === 'P2002') {
      res.status(400).json({ error: 'Username or email already exists' });
    } else {
      res.status(500).json({ error: 'Failed to update user' });
    }
  }
});

// Delete an account and all its data (admin only, can't delete yourself)
router.delete('/:id', requireAdmin, async (req, res) => {
  try {
    if (req.params.id === req.user!.id) {
      return res.status(400).json({ error: 'You cannot delete your own account' });
    }

    await prisma.user.delete({
      where: { id: req.params.id },
    });

    res.json({ message: 'User deleted successfully' });
  } catch (error: any) {
    if (error.code === 'P2025') {
      res.status(404).json({ error: 'User not found' });
    } else {
      res.status(500).json({ error: 'Failed to delete user' });
    }
  }
});

export default router;
