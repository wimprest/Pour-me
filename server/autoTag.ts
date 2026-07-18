import type { PrismaClient } from '@prisma/client';

/**
 * Heuristic classifier that links recipes to the seeded moods and flavor
 * profiles based on their name, ingredients, category, and tags.
 *
 * Without this, the mood/flavor filters in the UI would always be empty —
 * TheCocktailDB has no concept of moods, so we derive them ourselves.
 */

type Keywords = string[];

// Flavor profile name -> keywords matched against name + ingredients + tags
const FLAVOR_RULES: Record<string, Keywords> = {
  Creamy: ['cream', 'milk', 'baileys', 'ice cream', 'condensed', 'yogurt', 'advocaat'],
  Citrus: ['lemon', 'lime', 'orange', 'grapefruit', 'citrus', 'yuzu'],
  Fruity: [
    'juice', 'berry', 'berries', 'strawberr', 'raspberr', 'blackberr', 'banana',
    'peach', 'apple', 'mango', 'melon', 'cherry', 'apricot', 'passion', 'kiwi', 'grape',
  ],
  Tropical: ['pineapple', 'coconut', 'mango', 'passion fruit', 'guava', 'papaya', 'tiki'],
  Sweet: [
    'sugar', 'syrup', 'grenadine', 'honey', 'schnapps', 'amaretto',
    'chocolate', 'vanilla', 'caramel', 'kahlua', 'liqueur',
  ],
  Candy: ['candy', 'bubble gum', 'bubblegum', 'jolly', 'sour ball', 'midori', 'cotton'],
  Bitter: ['campari', 'bitters', 'aperol', 'fernet', 'amaro', 'vermouth', 'chartreuse'],
  Herbal: ['mint', 'basil', 'elderflower', 'sage', 'rosemary', 'thyme', 'gin', 'absinthe'],
  Spicy: ['ginger', 'pepper', 'jalapeno', 'cinnamon', 'spiced', 'chili', 'tabasco', 'clove'],
  Smoky: ['scotch', 'mezcal', 'islay', 'smoked', 'lapsang'],
  Refreshing: ['soda', 'tonic', 'sparkling', 'cucumber', 'lemonade', 'iced tea', 'spritz'],
  Bold: ['151', 'overproof', 'absinthe', 'everclear', 'cask', 'navy strength'],
};

// Mood name -> keywords
const MOOD_RULES: Record<string, Keywords> = {
  'Cozy Fireside': ['coffee', 'hot ', 'warm', 'toddy', 'cocoa', 'cider', 'brandy', 'mulled', 'irish coffee'],
  'Winter Wonderland': ['eggnog', 'egg nog', 'peppermint', 'cranberry', 'christmas', 'winter', 'nog'],
  'Summer Vibes': ['frozen', 'blended', 'watermelon', 'lemonade', 'iced tea', 'beach', 'cooler', 'slush'],
  'Tiki Paradise': ['tiki', 'mai tai', 'zombie', 'colada', 'hurricane', 'planter', 'scorpion'],
  'Brunch Buddies': ['mimosa', 'bellini', 'bloody mary', 'champagne', 'prosecco', 'brunch', 'breakfast'],
  'Party Time': ['shot', 'shooter', 'bomb', 'jello', 'punch', 'party'],
  'Romantic Evening': ['champagne', 'rose', 'chocolate', 'martini', 'kiss', 'love', 'valentine'],
  'Spring Celebration': ['elderflower', 'floral', 'lavender', 'hibiscus', 'spritz', 'blossom', 'garden'],
  'Autumn Harvest': ['apple', 'cinnamon', 'maple', 'pumpkin', 'spiced', 'pear', 'fig'],
  'Chill & Relax': ['highball', 'spritzer', 'wine', 'sangria', 'cooler', 'easy'],
};

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function matchNames(haystack: string, rules: Record<string, Keywords>): string[] {
  const matches: string[] = [];
  for (const [name, keywords] of Object.entries(rules)) {
    // Word-boundary match so "apple" doesn't hit "pineapple"; keywords may
    // still be prefixes ("strawberr" matches "strawberry" and "strawberries")
    if (keywords.some((kw) => new RegExp(`\\b${escapeRegex(kw)}`).test(haystack))) {
      matches.push(name);
    }
  }
  return matches;
}

export async function autoTagRecipes(prisma: PrismaClient): Promise<{ tagged: number }> {
  const [recipes, moods, flavors] = await Promise.all([
    prisma.recipe.findMany({
      include: { ingredients: { include: { ingredient: true } } },
    }),
    prisma.mood.findMany(),
    prisma.flavorProfile.findMany(),
  ]);

  const moodIdByName = new Map(moods.map((m) => [m.name, m.id]));
  const flavorIdByName = new Map(flavors.map((f) => [f.name, f.id]));

  let tagged = 0;

  for (const recipe of recipes) {
    const haystack = [
      recipe.name,
      recipe.category,
      recipe.tags,
      recipe.glass,
      ...recipe.ingredients.map((ri) => ri.ingredient.name),
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();

    const flavorNames = matchNames(haystack, FLAVOR_RULES);
    const moodNames = matchNames(haystack, MOOD_RULES);

    // Shots and punches are party drinks regardless of keywords
    if (recipe.category?.toLowerCase().includes('shot') && !moodNames.includes('Party Time')) {
      moodNames.push('Party Time');
    }

    if (flavorNames.length === 0 && moodNames.length === 0) continue;

    // Re-tagging is idempotent: clear existing links, then recreate
    await prisma.recipeFlavor.deleteMany({ where: { recipeId: recipe.id } });
    await prisma.recipeMood.deleteMany({ where: { recipeId: recipe.id } });

    for (const name of flavorNames) {
      const flavorProfileId = flavorIdByName.get(name);
      if (flavorProfileId) {
        await prisma.recipeFlavor.create({ data: { recipeId: recipe.id, flavorProfileId } });
      }
    }

    for (const name of moodNames) {
      const moodId = moodIdByName.get(name);
      if (moodId) {
        await prisma.recipeMood.create({ data: { recipeId: recipe.id, moodId } });
      }
    }

    tagged++;
  }

  return { tagged };
}
