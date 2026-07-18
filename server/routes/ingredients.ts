import express from 'express';
import { prisma } from '../index.js';

const router = express.Router();

// Get all ingredients
router.get('/', async (req, res) => {
  try {
    const { type, category, search } = req.query;

    const where: any = {};

    if (type) {
      where.type = type;
    }

    if (category) {
      where.category = category;
    }

    if (search) {
      // SQLite's LIKE is case-insensitive for ASCII, so plain `contains` works here
      where.name = {
        contains: search as string,
      };
    }

    const ingredients = await prisma.ingredient.findMany({
      where,
      orderBy: {
        name: 'asc',
      },
    });

    res.json(ingredients);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch ingredients' });
  }
});

// Get ingredient by ID
router.get('/:id', async (req, res) => {
  try {
    const ingredient = await prisma.ingredient.findUnique({
      where: { id: req.params.id },
    });

    if (!ingredient) {
      return res.status(404).json({ error: 'Ingredient not found' });
    }

    res.json(ingredient);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch ingredient' });
  }
});

// Create ingredient
router.post('/', async (req, res) => {
  try {
    const { name, type, category, description } = req.body;

    if (!name || !type) {
      return res.status(400).json({ error: 'Name and type are required' });
    }

    const ingredient = await prisma.ingredient.create({
      data: {
        name,
        type,
        category,
        description,
      },
    });

    res.status(201).json(ingredient);
  } catch (error: any) {
    if (error.code === 'P2002') {
      res.status(400).json({ error: 'Ingredient already exists' });
    } else {
      res.status(500).json({ error: 'Failed to create ingredient' });
    }
  }
});

// Update ingredient
router.put('/:id', async (req, res) => {
  try {
    const { name, type, category, description } = req.body;

    const ingredient = await prisma.ingredient.update({
      where: { id: req.params.id },
      data: {
        name,
        type,
        category,
        description,
      },
    });

    res.json(ingredient);
  } catch (error: any) {
    if (error.code === 'P2025') {
      res.status(404).json({ error: 'Ingredient not found' });
    } else {
      res.status(500).json({ error: 'Failed to update ingredient' });
    }
  }
});

// Delete ingredient
router.delete('/:id', async (req, res) => {
  try {
    await prisma.ingredient.delete({
      where: { id: req.params.id },
    });

    res.json({ message: 'Ingredient deleted successfully' });
  } catch (error: any) {
    if (error.code === 'P2025') {
      res.status(404).json({ error: 'Ingredient not found' });
    } else {
      res.status(500).json({ error: 'Failed to delete ingredient' });
    }
  }
});

// Get ingredient types
router.get('/meta/types', async (_req, res) => {
  try {
    const types = await prisma.ingredient.findMany({
      select: {
        type: true,
      },
      distinct: ['type'],
    });

    res.json(types.map(t => t.type));
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch ingredient types' });
  }
});

// Get ingredient categories
router.get('/meta/categories', async (_req, res) => {
  try {
    const categories = await prisma.ingredient.findMany({
      select: {
        category: true,
      },
      distinct: ['category'],
      where: {
        category: {
          not: null,
        },
      },
    });

    res.json(categories.map(c => c.category).filter(Boolean));
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch ingredient categories' });
  }
});

export default router;
