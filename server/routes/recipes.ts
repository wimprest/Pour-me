import express from 'express';
import { prisma } from '../index.js';
import { requireAdmin, requireSelfOrAdmin } from '../auth.js';

const router = express.Router();

// Get all recipes with filters
router.get('/', async (req, res) => {
  try {
    const { search, category, alcoholic, ingredient, mood, flavor } = req.query;
    const userId = req.user!.id;

    const where: any = {};

    if (search) {
      where.OR = [
        { name: { contains: search as string } },
        { instructions: { contains: search as string } },
      ];
    }

    if (category) {
      where.category = category;
    }

    if (alcoholic) {
      where.alcoholic = alcoholic;
    }

    if (ingredient) {
      where.ingredients = {
        some: {
          ingredient: {
            name: {
              contains: ingredient as string,
            },
          },
        },
      };
    }

    if (mood) {
      where.moods = {
        some: {
          mood: {
            name: mood as string,
          },
        },
      };
    }

    if (flavor) {
      where.flavors = {
        some: {
          flavorProfile: {
            name: flavor as string,
          },
        },
      };
    }

    const recipes = await prisma.recipe.findMany({
      where,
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
        favorites: {
          where: {
            userId,
          },
        },
      },
      orderBy: {
        name: 'asc',
      },
    });

    res.json(recipes);
  } catch (error) {
    console.error('Error fetching recipes:', error);
    res.status(500).json({ error: 'Failed to fetch recipes' });
  }
});

// Get makeable recipes based on user inventory (own, or any user's if admin)
router.get('/makeable/:userId', requireSelfOrAdmin(), async (req, res) => {
  try {
    const userId = req.params.userId;

    // Get user's inventory
    const inventory = await prisma.inventoryItem.findMany({
      where: { userId },
      include: { ingredient: true },
    });

    const userIngredientIds = inventory.map(item => item.ingredientId);

    // Get all recipes
    const allRecipes = await prisma.recipe.findMany({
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
    });

    // Filter recipes where user has all required (non-optional) ingredients
    const makeableRecipes = allRecipes.filter(recipe => {
      const requiredIngredients = recipe.ingredients.filter(ri => !ri.optional);
      return requiredIngredients.every(ri => userIngredientIds.includes(ri.ingredientId));
    });

    res.json(makeableRecipes);
  } catch (error) {
    console.error('Error fetching makeable recipes:', error);
    res.status(500).json({ error: 'Failed to fetch makeable recipes' });
  }
});

// Get random recipe
router.get('/random', async (req, res) => {
  try {
    const userId = req.user!.id;

    // Count total recipes
    const count = await prisma.recipe.count();

    if (count === 0) {
      return res.status(404).json({ error: 'No recipes found' });
    }

    // Get random index
    const randomIndex = Math.floor(Math.random() * count);

    // Get random recipe
    const recipe = await prisma.recipe.findMany({
      skip: randomIndex,
      take: 1,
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
        favorites: {
          where: {
            userId,
          },
        },
      },
    });

    res.json(recipe[0]);
  } catch (error) {
    console.error('Error fetching random recipe:', error);
    res.status(500).json({ error: 'Failed to fetch random recipe' });
  }
});

// Get recipe by ID
router.get('/:id', async (req, res) => {
  try {
    const userId = req.user!.id;

    const recipe = await prisma.recipe.findUnique({
      where: { id: req.params.id },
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
        favorites: {
          where: {
            userId,
          },
        },
      },
    });

    if (!recipe) {
      return res.status(404).json({ error: 'Recipe not found' });
    }

    res.json(recipe);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch recipe' });
  }
});

// Create a stock recipe (shared catalog — admin only; friends use custom recipes)
router.post('/', requireAdmin, async (req, res) => {
  try {
    const {
      name,
      cocktailDbId,
      category,
      alcoholic,
      glass,
      instructions,
      imageUrl,
      videoUrl,
      tags,
      ingredients,
      moods,
      flavors,
    } = req.body;

    if (!name || !instructions) {
      return res.status(400).json({ error: 'Name and instructions are required' });
    }

    const recipe = await prisma.recipe.create({
      data: {
        name,
        cocktailDbId,
        category,
        alcoholic,
        glass,
        instructions,
        imageUrl,
        videoUrl,
        tags,
      },
    });

    // Add ingredients if provided
    if (ingredients && Array.isArray(ingredients)) {
      for (const ing of ingredients) {
        await prisma.recipeIngredient.create({
          data: {
            recipeId: recipe.id,
            ingredientId: ing.ingredientId,
            measure: ing.measure,
            optional: ing.optional || false,
          },
        });
      }
    }

    // Add moods if provided
    if (moods && Array.isArray(moods)) {
      for (const moodId of moods) {
        await prisma.recipeMood.create({
          data: {
            recipeId: recipe.id,
            moodId,
          },
        });
      }
    }

    // Add flavors if provided
    if (flavors && Array.isArray(flavors)) {
      for (const flavorId of flavors) {
        await prisma.recipeFlavor.create({
          data: {
            recipeId: recipe.id,
            flavorProfileId: flavorId,
          },
        });
      }
    }

    res.status(201).json(recipe);
  } catch (error: any) {
    console.error('Error creating recipe:', error);
    if (error.code === 'P2002') {
      res.status(400).json({ error: 'Recipe already exists' });
    } else {
      res.status(500).json({ error: 'Failed to create recipe' });
    }
  }
});

export default router;
