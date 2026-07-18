import express from 'express';
import { prisma } from '../index.js';
import { requireAdmin } from '../auth.js';

const router = express.Router();

// Get all flavor profiles
router.get('/', async (_req, res) => {
  try {
    const flavors = await prisma.flavorProfile.findMany({
      orderBy: {
        name: 'asc',
      },
    });

    res.json(flavors);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch flavor profiles' });
  }
});

// Get flavor profile by ID
router.get('/:id', async (req, res) => {
  try {
    const flavor = await prisma.flavorProfile.findUnique({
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

    if (!flavor) {
      return res.status(404).json({ error: 'Flavor profile not found' });
    }

    res.json(flavor);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch flavor profile' });
  }
});

// Create flavor profile (shared taxonomy — admin only)
router.post('/', requireAdmin, async (req, res) => {
  try {
    const { name, description } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'Name is required' });
    }

    const flavor = await prisma.flavorProfile.create({
      data: {
        name,
        description,
      },
    });

    res.status(201).json(flavor);
  } catch (error: any) {
    if (error.code === 'P2002') {
      res.status(400).json({ error: 'Flavor profile already exists' });
    } else {
      res.status(500).json({ error: 'Failed to create flavor profile' });
    }
  }
});

export default router;
