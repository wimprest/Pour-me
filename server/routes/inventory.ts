import express from 'express';
import { prisma } from '../index.js';
import { requireSelfOrAdmin } from '../auth.js';

const router = express.Router();

// Get user's inventory (own, or any user's if admin)
router.get('/user/:userId', requireSelfOrAdmin(), async (req, res) => {
  try {
    const inventory = await prisma.inventoryItem.findMany({
      where: {
        userId: req.params.userId,
      },
      include: {
        ingredient: true,
      },
      orderBy: {
        ingredient: {
          name: 'asc',
        },
      },
    });

    res.json(inventory);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch inventory' });
  }
});

// Add item to inventory (always the caller's own — identity comes from the session)
router.post('/', async (req, res) => {
  try {
    const { ingredientId, brand, quantity, unit, notes } = req.body;
    const userId = req.user!.id;

    if (!ingredientId) {
      return res.status(400).json({ error: 'ingredientId is required' });
    }

    const item = await prisma.inventoryItem.create({
      data: {
        userId,
        ingredientId,
        brand,
        quantity,
        unit,
        notes,
      },
      include: {
        ingredient: true,
      },
    });

    res.status(201).json(item);
  } catch (error: any) {
    if (error.code === 'P2002') {
      res.status(400).json({ error: 'This item already exists in inventory' });
    } else {
      res.status(500).json({ error: 'Failed to add item to inventory' });
    }
  }
});

// Update inventory item (own items only)
router.put('/:id', async (req, res) => {
  try {
    const { brand, quantity, unit, notes } = req.body;

    const existing = await prisma.inventoryItem.findUnique({ where: { id: req.params.id } });
    if (existing && existing.userId !== req.user!.id && !req.user!.isAdmin) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const item = await prisma.inventoryItem.update({
      where: { id: req.params.id },
      data: {
        brand,
        quantity,
        unit,
        notes,
      },
      include: {
        ingredient: true,
      },
    });

    res.json(item);
  } catch (error: any) {
    if (error.code === 'P2025') {
      res.status(404).json({ error: 'Inventory item not found' });
    } else {
      res.status(500).json({ error: 'Failed to update inventory item' });
    }
  }
});

// Delete inventory item (own items only)
router.delete('/:id', async (req, res) => {
  try {
    const existing = await prisma.inventoryItem.findUnique({ where: { id: req.params.id } });
    if (existing && existing.userId !== req.user!.id && !req.user!.isAdmin) {
      return res.status(403).json({ error: 'Access denied' });
    }

    await prisma.inventoryItem.delete({
      where: { id: req.params.id },
    });

    res.json({ message: 'Item removed from inventory' });
  } catch (error: any) {
    if (error.code === 'P2025') {
      res.status(404).json({ error: 'Inventory item not found' });
    } else {
      res.status(500).json({ error: 'Failed to remove item from inventory' });
    }
  }
});

export default router;
