import express from 'express';
import axios from 'axios';
import { prisma } from '../index.js';
import { autoTagRecipes } from '../autoTag.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const router = express.Router();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const COCKTAIL_DB_API = 'https://www.thecocktaildb.com/api/json/v1/1';

// Helper function to download and save an image
async function downloadImage(url: string, drinkId: string): Promise<string | null> {
  try {
    if (!url) return null;

    // Create images directory if it doesn't exist
    const imagesDir = path.join(__dirname, '../../public/images/drinks');
    if (!fs.existsSync(imagesDir)) {
      fs.mkdirSync(imagesDir, { recursive: true });
    }

    // Get file extension from URL
    const ext = path.extname(new URL(url).pathname) || '.jpg';
    const filename = `${drinkId}${ext}`;
    const filepath = path.join(imagesDir, filename);

    // Download image
    const response = await axios.get(url, {
      responseType: 'arraybuffer',
      timeout: 10000, // 10 second timeout
    });

    // Save to file
    fs.writeFileSync(filepath, response.data);

    // Return relative URL path
    return `/images/drinks/${filename}`;
  } catch (error) {
    console.error(`Failed to download image for drink ${drinkId}:`, error);
    // Return original URL as fallback
    return url;
  }
}

// Import recipes from TheCocktailDB
router.post('/import', async (_req, res) => {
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

          // Download and save drink image locally
          const localImageUrl = await downloadImage(drink.strDrinkThumb, drink.idDrink);

          // Create recipe
          const recipe = await prisma.recipe.create({
            data: {
              cocktailDbId: drink.idDrink,
              name: drink.strDrink,
              category: drink.strCategory,
              alcoholic: drink.strAlcoholic,
              glass: drink.strGlass,
              instructions: drink.strInstructions,
              imageUrl: localImageUrl,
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
                name: ingredientName.trim(),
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

    // Classify everything we just imported so mood/flavor filters work
    const { tagged } = await autoTagRecipes(prisma);

    res.json({
      message: 'Import completed',
      imported: importedCount,
      skipped: skippedCount,
      tagged,
      total: importedCount + skippedCount,
    });
  } catch (error) {
    console.error('Error importing from CocktailDB:', error);
    res.status(500).json({ error: 'Failed to import recipes' });
  }
});

// Re-run mood/flavor classification without re-importing
router.post('/tag', async (_req, res) => {
  try {
    const { tagged } = await autoTagRecipes(prisma);
    res.json({ message: 'Tagging completed', tagged });
  } catch (error) {
    console.error('Error tagging recipes:', error);
    res.status(500).json({ error: 'Failed to tag recipes' });
  }
});

// NOTE: We only use the import endpoint above.
// After the one-time import, all recipe data is served from our local database.
// This respects TheCocktailDB's API and ensures the app works offline.

export default router;
