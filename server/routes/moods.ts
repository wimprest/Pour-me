import express from 'express';
import { prisma } from '../index.js';
import { requireAdmin } from '../auth.js';

const router = express.Router();

// Get all moods
router.get('/', async (_req, res) => {
  try {
    const moods = await prisma.mood.findMany({
      orderBy: {
        name: 'asc',
      },
    });

    res.json(moods);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch moods' });
  }
});

// Get mood by ID
router.get('/:id', async (req, res) => {
  try {
    const mood = await prisma.mood.findUnique({
      where: { id: req.params.id },
      include: {
        recipes: {
          include: {
            recipe: {
              include: {
                ingredients: {
                  include: {
                    ingredient: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!mood) {
      return res.status(404).json({ error: 'Mood not found' });
    }

    res.json(mood);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch mood' });
  }
});

// Create mood (shared taxonomy — admin only)
router.post('/', requireAdmin, async (req, res) => {
  try {
    const { name, description, icon } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'Name is required' });
    }

    const mood = await prisma.mood.create({
      data: {
        name,
        description,
        icon,
      },
    });

    res.status(201).json(mood);
  } catch (error: any) {
    if (error.code === 'P2002') {
      res.status(400).json({ error: 'Mood already exists' });
    } else {
      res.status(500).json({ error: 'Failed to create mood' });
    }
  }
});

export default router;
