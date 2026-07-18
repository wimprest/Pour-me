import express from 'express';
import { prisma } from '../index.js';
import { requireSelfOrAdmin } from '../auth.js';

const router = express.Router();

// Get user's favorites (own, or any user's if admin)
router.get('/user/:userId', requireSelfOrAdmin(), async (req, res) => {
  try {
    const favorites = await prisma.favorite.findMany({
      where: {
        userId: req.params.userId,
      },
      include: {
        recipe: {
          include: {
            ingredients: {
              include: {
                ingredient: true,
              },
            },
            moods: {
              include: {
                mood: true,
              },
            },
            flavors: {
              include: {
                flavorProfile: true,
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    res.json(favorites);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch favorites' });
  }
});

// Add recipe to favorites (always the caller's own)
router.post('/', async (req, res) => {
  try {
    const { recipeId, notes } = req.body;
    const userId = req.user!.id;

    if (!recipeId) {
      return res.status(400).json({ error: 'recipeId is required' });
    }

    const favorite = await prisma.favorite.create({
      data: {
        userId,
        recipeId,
        notes,
      },
      include: {
        recipe: true,
      },
    });

    res.status(201).json(favorite);
  } catch (error: any) {
    if (error.code === 'P2002') {
      res.status(400).json({ error: 'Recipe already in favorites' });
    } else {
      res.status(500).json({ error: 'Failed to add favorite' });
    }
  }
});

// Update favorite notes (own favorites only)
router.put('/:id', async (req, res) => {
  try {
    const { notes } = req.body;

    const existing = await prisma.favorite.findUnique({ where: { id: req.params.id } });
    if (existing && existing.userId !== req.user!.id && !req.user!.isAdmin) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const favorite = await prisma.favorite.update({
      where: { id: req.params.id },
      data: { notes },
    });

    res.json(favorite);
  } catch (error: any) {
    if (error.code === 'P2025') {
      res.status(404).json({ error: 'Favorite not found' });
    } else {
      res.status(500).json({ error: 'Failed to update favorite' });
    }
  }
});

// Remove from favorites (own favorites only)
router.delete('/:id', async (req, res) => {
  try {
    const existing = await prisma.favorite.findUnique({ where: { id: req.params.id } });
    if (existing && existing.userId !== req.user!.id && !req.user!.isAdmin) {
      return res.status(403).json({ error: 'Access denied' });
    }

    await prisma.favorite.delete({
      where: { id: req.params.id },
    });

    res.json({ message: 'Removed from favorites' });
  } catch (error: any) {
    if (error.code === 'P2025') {
      res.status(404).json({ error: 'Favorite not found' });
    } else {
      res.status(500).json({ error: 'Failed to remove favorite' });
    }
  }
});

// Remove by userId and recipeId (own favorites only)
router.delete('/user/:userId/recipe/:recipeId', requireSelfOrAdmin(), async (req, res) => {
  try {
    const { userId, recipeId } = req.params;

    await prisma.favorite.delete({
      where: {
        userId_recipeId: {
          userId,
          recipeId,
        },
      },
    });

    res.json({ message: 'Removed from favorites' });
  } catch (error: any) {
    if (error.code === 'P2025') {
      res.status(404).json({ error: 'Favorite not found' });
    } else {
      res.status(500).json({ error: 'Failed to remove favorite' });
    }
  }
});

export default router;
