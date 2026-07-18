import express from 'express';
import { prisma } from '../index.js';
import { requireSelfOrAdmin } from '../auth.js';

const router = express.Router();

// Get user's custom recipes (own, or any user's if admin)
router.get('/user/:userId', requireSelfOrAdmin(), async (req, res) => {
  try {
    const recipes = await prisma.customRecipe.findMany({
      where: {
        userId: req.params.userId,
      },
      include: {
        ingredients: true,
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
      orderBy: {
        createdAt: 'desc',
      },
    });

    res.json(recipes);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch custom recipes' });
  }
});

// Get custom recipe by ID
router.get('/:id', async (req, res) => {
  try {
    const recipe = await prisma.customRecipe.findUnique({
      where: { id: req.params.id },
      include: {
        ingredients: true,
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
    });

    if (!recipe) {
      return res.status(404).json({ error: 'Custom recipe not found' });
    }

    res.json(recipe);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch custom recipe' });
  }
});

// Create custom recipe (always the caller's own)
router.post('/', async (req, res) => {
  try {
    const {
      name,
      category,
      glass,
      instructions,
      imageUrl,
      notes,
      ingredients,
      moods,
      flavors,
    } = req.body;
    const userId = req.user!.id;

    if (!name || !instructions) {
      return res.status(400).json({ error: 'name and instructions are required' });
    }

    const recipe = await prisma.customRecipe.create({
      data: {
        userId,
        name,
        category,
        glass,
        instructions,
        imageUrl,
        notes,
      },
    });

    // Add ingredients if provided
    if (ingredients && Array.isArray(ingredients)) {
      for (const ing of ingredients) {
        await prisma.customRecipeIngredient.create({
          data: {
            customRecipeId: recipe.id,
            ingredientName: ing.ingredientName,
            measure: ing.measure,
            optional: ing.optional || false,
          },
        });
      }
    }

    // Add moods if provided
    if (moods && Array.isArray(moods)) {
      for (const moodId of moods) {
        await prisma.customRecipeMood.create({
          data: {
            customRecipeId: recipe.id,
            moodId,
          },
        });
      }
    }

    // Add flavors if provided
    if (flavors && Array.isArray(flavors)) {
      for (const flavorId of flavors) {
        await prisma.customRecipeFlavor.create({
          data: {
            customRecipeId: recipe.id,
            flavorProfileId: flavorId,
          },
        });
      }
    }

    res.status(201).json(recipe);
  } catch (error) {
    console.error('Error creating custom recipe:', error);
    res.status(500).json({ error: 'Failed to create custom recipe' });
  }
});

// Update custom recipe (own recipes only)
router.put('/:id', async (req, res) => {
  try {
    const { name, category, glass, instructions, imageUrl, notes, ingredients } = req.body;

    const existing = await prisma.customRecipe.findUnique({ where: { id: req.params.id } });
    if (existing && existing.userId !== req.user!.id && !req.user!.isAdmin) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const recipe = await prisma.customRecipe.update({
      where: { id: req.params.id },
      data: {
        name,
        category,
        glass,
        instructions,
        imageUrl,
        notes,
      },
    });

    // Replace the ingredient list when one is provided
    if (Array.isArray(ingredients)) {
      await prisma.customRecipeIngredient.deleteMany({
        where: { customRecipeId: recipe.id },
      });
      for (const ing of ingredients) {
        if (!ing.ingredientName) continue;
        await prisma.customRecipeIngredient.create({
          data: {
            customRecipeId: recipe.id,
            ingredientName: ing.ingredientName,
            measure: ing.measure,
            optional: ing.optional || false,
          },
        });
      }
    }

    res.json(recipe);
  } catch (error: any) {
    if (error.code === 'P2025') {
      res.status(404).json({ error: 'Custom recipe not found' });
    } else {
      res.status(500).json({ error: 'Failed to update custom recipe' });
    }
  }
});

// Delete custom recipe (own recipes only)
router.delete('/:id', async (req, res) => {
  try {
    const existing = await prisma.customRecipe.findUnique({ where: { id: req.params.id } });
    if (existing && existing.userId !== req.user!.id && !req.user!.isAdmin) {
      return res.status(403).json({ error: 'Access denied' });
    }

    await prisma.customRecipe.delete({
      where: { id: req.params.id },
    });

    res.json({ message: 'Custom recipe deleted successfully' });
  } catch (error: any) {
    if (error.code === 'P2025') {
      res.status(404).json({ error: 'Custom recipe not found' });
    } else {
      res.status(500).json({ error: 'Failed to delete custom recipe' });
    }
  }
});

export default router;
