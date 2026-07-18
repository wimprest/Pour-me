import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { prisma } from './index.js';

export interface AuthUser {
  id: string;
  username: string;
  isAdmin: boolean;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export const COOKIE_NAME = 'pourme_token';
const TOKEN_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days

const JWT_SECRET = process.env.JWT_SECRET || 'pour-me-dev-secret-change-in-production';
if (!process.env.JWT_SECRET && process.env.NODE_ENV === 'production') {
  console.warn(
    '⚠️  JWT_SECRET is not set. Using an insecure default — set JWT_SECRET before exposing this server to the internet.'
  );
}

export function signToken(userId: string): string {
  return jwt.sign({ sub: userId }, JWT_SECRET, { expiresIn: TOKEN_TTL_SECONDS });
}

export function setAuthCookie(res: Response, userId: string): void {
  res.cookie(COOKIE_NAME, signToken(userId), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: TOKEN_TTL_SECONDS * 1000,
  });
}

export function clearAuthCookie(res: Response): void {
  res.clearCookie(COOKIE_NAME);
}

/** Populates req.user from the auth cookie; 401 if missing or invalid. */
export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  try {
    const token = req.cookies?.[COOKIE_NAME];
    if (!token) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const payload = jwt.verify(token, JWT_SECRET) as { sub?: string };
    if (!payload.sub) {
      return res.status(401).json({ error: 'Invalid token' });
    }

    const user = await prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user) {
      return res.status(401).json({ error: 'User no longer exists' });
    }

    req.user = { id: user.id, username: user.username, isAdmin: user.isAdmin };
    next();
  } catch {
    return res.status(401).json({ error: 'Not authenticated' });
  }
}

/** Must run after requireAuth. */
export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!req.user?.isAdmin) {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
}

/**
 * Must run after requireAuth. Allows the request only when the :userId route
 * param is the caller's own id (or the caller is an admin). This is what keeps
 * one friend from reading another friend's bar.
 */
export function requireSelfOrAdmin(paramName = 'userId') {
  return (req: Request, res: Response, next: NextFunction) => {
    if (req.user?.isAdmin || req.params[paramName] === req.user?.id) {
      return next();
    }
    return res.status(403).json({ error: 'Access denied' });
  };
}
