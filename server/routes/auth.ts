import express from 'express';
import bcrypt from 'bcryptjs';
import { prisma } from '../index.js';
import { requireAuth, setAuthCookie, clearAuthCookie } from '../auth.js';

const router = express.Router();

// First-run detection: the frontend shows a "create your admin account"
// screen instead of a login form when no accounts exist yet
router.get('/status', async (_req, res) => {
  try {
    const userCount = await prisma.user.count();
    res.json({ needsSetup: userCount === 0 });
  } catch {
    res.status(500).json({ error: 'Failed to check setup status' });
  }
});

// Create the first (admin) account. Only works while the database has no
// users at all, so it can't be abused after setup.
router.post('/setup', async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password || password.length < 8) {
      return res
        .status(400)
        .json({ error: 'Username and a password of at least 8 characters are required' });
    }

    const userCount = await prisma.user.count();
    if (userCount > 0) {
      return res.status(403).json({ error: 'Setup has already been completed' });
    }

    const user = await prisma.user.create({
      data: {
        username,
        passwordHash: await bcrypt.hash(password, 10),
        isAdmin: true,
      },
    });

    setAuthCookie(res, user.id);
    res.status(201).json({ id: user.id, username: user.username, isAdmin: user.isAdmin });
  } catch {
    res.status(500).json({ error: 'Failed to complete setup' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required' });
    }

    const user = await prisma.user.findUnique({ where: { username } });

    // Same error for unknown user and wrong password — don't leak which
    if (!user?.passwordHash || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ error: 'Invalid username or password' });
    }

    setAuthCookie(res, user.id);
    res.json({ id: user.id, username: user.username, isAdmin: user.isAdmin });
  } catch {
    res.status(500).json({ error: 'Login failed' });
  }
});

router.post('/logout', (_req, res) => {
  clearAuthCookie(res);
  res.json({ message: 'Logged out' });
});

router.get('/me', requireAuth, (req, res) => {
  res.json(req.user);
});

router.put('/password', requireAuth, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword || newPassword.length < 8) {
      return res
        .status(400)
        .json({ error: 'Current password and a new password of at least 8 characters are required' });
    }

    const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
    if (!user?.passwordHash || !(await bcrypt.compare(currentPassword, user.passwordHash))) {
      return res.status(401).json({ error: 'Current password is incorrect' });
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash: await bcrypt.hash(newPassword, 10) },
    });

    res.json({ message: 'Password updated' });
  } catch {
    res.status(500).json({ error: 'Failed to update password' });
  }
});

export default router;
