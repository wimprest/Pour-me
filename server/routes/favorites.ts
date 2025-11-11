import express from 'express';
import { prisma } from '../index.js';

const router = express.Router();

// Get user's favorites
router.get('/user/:userId', async (req, res) => {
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

// Add recipe to favorites
router.post('/', async (req, res) => {
  try {
    const { userId, recipeId, notes } = req.body;

    if (!userId || !recipeId) {
      return res.status(400).json({ error: 'userId and recipeId are required' });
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

// Update favorite notes
router.put('/:id', async (req, res) => {
  try {
    const { notes } = req.body;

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

// Remove from favorites
router.delete('/:id', async (req, res) => {
  try {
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

// Remove by userId and recipeId
router.delete('/user/:userId/recipe/:recipeId', async (req, res) => {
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
