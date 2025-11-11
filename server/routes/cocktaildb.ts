import express from 'express';
import axios from 'axios';
import { prisma } from '../index.js';

const router = express.Router();

const COCKTAIL_DB_API = 'https://www.thecocktaildb.com/api/json/v1/1';

// Import recipes from TheCocktailDB
router.post('/import', async (req, res) => {
  try {
    // Fetch all cocktails by first letter
    const letters = 'abcdefghijklmnopqrstuvwxyz'.split('');
    let importedCount = 0;
    let skippedCount = 0;

    for (const letter of letters) {
      try {
        const response = await axios.get(`${COCKTAIL_DB_API}/search.php?f=${letter}`);
        const drinks = response.data.drinks;

        if (!drinks) continue;

        for (const drink of drinks) {
          // Check if recipe already exists
          const existing = await prisma.recipe.findUnique({
            where: { cocktailDbId: drink.idDrink },
          });

          if (existing) {
            skippedCount++;
            continue;
          }

          // Create recipe
          const recipe = await prisma.recipe.create({
            data: {
              cocktailDbId: drink.idDrink,
              name: drink.strDrink,
              category: drink.strCategory,
              alcoholic: drink.strAlcoholic,
              glass: drink.strGlass,
              instructions: drink.strInstructions,
              imageUrl: drink.strDrinkThumb,
              videoUrl: drink.strVideo,
              tags: drink.strTags,
            },
          });

          // Add ingredients
          for (let i = 1; i <= 15; i++) {
            const ingredientName = drink[`strIngredient${i}`];
            const measure = drink[`strMeasure${i}`];

            if (!ingredientName) continue;

            // Find or create ingredient
            let ingredient = await prisma.ingredient.findFirst({
              where: {
                name: {
                  equals: ingredientName.trim(),
                  mode: 'insensitive',
                },
              },
            });

            if (!ingredient) {
              // Determine type based on common categories
              let type = 'mixer';
              let category = null;

              const lowerName = ingredientName.toLowerCase();
              if (lowerName.includes('vodka') || lowerName.includes('rum') ||
                  lowerName.includes('gin') || lowerName.includes('whiskey') ||
                  lowerName.includes('tequila') || lowerName.includes('bourbon')) {
                type = 'spirit';
                if (lowerName.includes('vodka')) category = 'vodka';
                if (lowerName.includes('rum')) category = 'rum';
                if (lowerName.includes('gin')) category = 'gin';
                if (lowerName.includes('whiskey') || lowerName.includes('bourbon')) category = 'whiskey';
                if (lowerName.includes('tequila')) category = 'tequila';
              } else if (lowerName.includes('juice') || lowerName.includes('soda') ||
                         lowerName.includes('water') || lowerName.includes('cola')) {
                type = 'mixer';
              } else if (lowerName.includes('liqueur') || lowerName.includes('schnapps') ||
                         lowerName.includes('vermouth') || lowerName.includes('bitters')) {
                type = 'liqueur';
              } else if (lowerName.includes('mint') || lowerName.includes('lime') ||
                         lowerName.includes('lemon') || lowerName.includes('orange') ||
                         lowerName.includes('cherry')) {
                type = 'garnish';
              }

              ingredient = await prisma.ingredient.create({
                data: {
                  name: ingredientName.trim(),
                  type,
                  category,
                },
              });
            }

            // Create recipe ingredient
            await prisma.recipeIngredient.create({
              data: {
                recipeId: recipe.id,
                ingredientId: ingredient.id,
                measure: measure?.trim() || null,
              },
            });
          }

          importedCount++;
        }
      } catch (error) {
        console.error(`Error fetching cocktails for letter ${letter}:`, error);
      }
    }

    res.json({
      message: 'Import completed',
      imported: importedCount,
      skipped: skippedCount,
      total: importedCount + skippedCount,
    });
  } catch (error) {
    console.error('Error importing from CocktailDB:', error);
    res.status(500).json({ error: 'Failed to import recipes' });
  }
});

// Search TheCocktailDB by name
router.get('/search', async (req, res) => {
  try {
    const { name } = req.query;

    if (!name) {
      return res.status(400).json({ error: 'Name parameter is required' });
    }

    const response = await axios.get(`${COCKTAIL_DB_API}/search.php?s=${name}`);
    res.json(response.data);
  } catch (error) {
    console.error('Error searching CocktailDB:', error);
    res.status(500).json({ error: 'Failed to search recipes' });
  }
});

// Get random cocktail from TheCocktailDB
router.get('/random', async (req, res) => {
  try {
    const response = await axios.get(`${COCKTAIL_DB_API}/random.php`);
    res.json(response.data);
  } catch (error) {
    console.error('Error fetching random cocktail:', error);
    res.status(500).json({ error: 'Failed to fetch random cocktail' });
  }
});

export default router;
