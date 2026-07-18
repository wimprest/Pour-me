import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { PrismaClient } from '@prisma/client';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;

// Initialize Prisma Client
export const prisma = new PrismaClient();

import { requireAuth, requireAdmin } from './auth.js';
import authRoutes from './routes/auth.js';
import userRoutes from './routes/users.js';
import ingredientRoutes from './routes/ingredients.js';
import inventoryRoutes from './routes/inventory.js';
import recipeRoutes from './routes/recipes.js';
import favoriteRoutes from './routes/favorites.js';
import moodRoutes from './routes/moods.js';
import flavorRoutes from './routes/flavors.js';
import customRecipeRoutes from './routes/customRecipes.js';
import cocktailDbRoutes from './routes/cocktaildb.js';

// Middleware
app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
app.use(cookieParser());

// Serve static files (downloaded images)
app.use('/images', express.static(path.join(__dirname, '../public/images')));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Public: login / first-run setup
app.use('/api/auth', authRoutes);

// Everything below requires a signed-in user
app.use('/api/users', requireAuth, userRoutes);
app.use('/api/ingredients', requireAuth, ingredientRoutes);
app.use('/api/inventory', requireAuth, inventoryRoutes);
app.use('/api/recipes', requireAuth, recipeRoutes);
app.use('/api/favorites', requireAuth, favoriteRoutes);
app.use('/api/moods', requireAuth, moodRoutes);
app.use('/api/flavors', requireAuth, flavorRoutes);
app.use('/api/custom-recipes', requireAuth, customRecipeRoutes);
// Importing/tagging mutates the shared recipe catalog — admins only
app.use('/api/cocktaildb', requireAuth, requireAdmin, cocktailDbRoutes);

// In production, serve the built frontend from the same server so the whole
// app deploys as one Node process
const distDir = path.join(__dirname, '../dist');
if (fs.existsSync(path.join(distDir, 'index.html'))) {
  app.use(express.static(distDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/images')) return next();
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

// Error handling middleware
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Error:', err);
  res.status(500).json({ error: 'Internal server error', message: err.message });
});

// Start server
app.listen(PORT, () => {
  console.log(`🍹 Pour Me server running on http://localhost:${PORT}`);
});

// Graceful shutdown
process.on('SIGINT', async () => {
  await prisma.$disconnect();
  process.exit(0);
});
