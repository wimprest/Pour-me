# 🍸 Pour Me

Your personal cocktail companion - manage your bar inventory, discover new recipes, and never wonder what to make again!

## Features

- 📦 **Inventory Management**: Track what spirits, mixers, and garnishes you have on hand
- 🍹 **Recipe Database**: Access hundreds of cocktail recipes from TheCocktailDB
- 🎲 **Random Drink Generator**: Feeling adventurous? Roll the dice for a surprise!
- ✨ **Smart Suggestions**: See what you can make with your current inventory
- 🎭 **Mood-Based Discovery**: Find drinks by vibe (Cozy Fireside, Summer Vibes, Party Time, etc.)
- 🍓 **Flavor Profiles**: Search by taste (Fruity, Bitter, Sweet, Tropical, etc.)
- ⭐ **Favorites**: Save your go-to recipes
- 📝 **Custom Recipes**: Add your own signature creations
- 👥 **Multi-User**: Each installation supports multiple users with separate inventories
- 📱 **Cross-Platform**: Works on Windows, Mac, Linux, iOS, and Android

## Offline-First Design

This app is designed to be **completely self-contained** and respectful of TheCocktailDB's resources:

- 🔄 **One-Time Import**: Download all recipes and images once during setup
- 💾 **Local Storage**: Everything (recipes, images, data) stored in your local SQLite database
- 🚫 **No Ongoing API Calls**: After import, zero internet connectivity required
- ⚡ **Fast & Private**: All operations happen locally on your device
- 🤝 **Ethical**: Respects TheCocktailDB's bandwidth and API limits

**Storage Requirements**: ~50-100MB for all recipes and images.

## Tech Stack

- **Frontend**: React + TypeScript + Vite + Tailwind CSS
- **Backend**: Express + Node.js
- **Database**: SQLite with Prisma ORM
- **Desktop**: Electron
- **Mobile**: Capacitor
- **Data Source**: TheCocktailDB API

## Getting Started

### Prerequisites

- Node.js 18+ and npm
- Git

### Installation

**Choose one of two paths:**

#### Option A: Quick Setup (With Pre-Populated Bundle) ⚡

If this repository includes the data bundle (`data/pourme-data.zip`):

```bash
git clone <your-repo-url>
cd Pour-me
npm run setup:bundled
npm run dev
```

**Done!** App ready in 1-2 minutes with all recipes and images pre-loaded. 🎉

---

#### Option B: Manual Import (Without Bundle)

If you need to import data yourself:

1. **Clone and install**
   ```bash
   git clone <your-repo-url>
   cd Pour-me
   npm install
   ```

2. **Set up environment**
   ```bash
   cp .env.example .env
   ```

3. **Initialize database**
   ```bash
   npm run setup
   ```

4. **Start development servers**
   ```bash
   npm run dev
   ```
   - Vite dev server: http://localhost:3000
   - Express API: http://localhost:3001

5. **Import recipes (one-time)**
   - Open http://localhost:3000
   - Go to Settings
   - Click "Import Recipes Once"
   - Wait 3-5 minutes for 600+ recipes and images
   - After import, app works completely offline!

---

**For Distributors**: See [DISTRIBUTION.md](DISTRIBUTION.md) for how to create and distribute the data bundle.

### Building for Production

#### Web Application
```bash
npm run build
npm run build:server
```

#### Desktop (Electron)
```bash
npm run build
npm run build:server
npm run electron:build
```

The built application will be in the `dist/` folder.

#### Mobile (Capacitor)

**iOS:**
```bash
npm install @capacitor/ios
npx cap add ios
npm run build
npx cap sync
npx cap open ios
```

**Android:**
```bash
npm install @capacitor/android
npx cap add android
npm run build
npx cap sync
npx cap open android
```

## Project Structure

```
Pour-me/
├── electron/          # Electron main process files
├── prisma/           # Database schema and migrations
├── server/           # Express backend
│   ├── routes/       # API endpoints
│   ├── index.ts      # Server entry point
│   └── seed.ts       # Database seeding script
├── src/              # React frontend
│   ├── components/   # Reusable components
│   ├── pages/        # Page components
│   ├── lib/          # API client and utilities
│   ├── store/        # Zustand state management
│   ├── App.tsx       # Main app component
│   └── main.tsx      # Entry point
├── package.json
└── README.md
```

## Usage Guide

### Managing Inventory

1. Navigate to the **Inventory** tab
2. Click **Add Item** to add spirits, mixers, or garnishes
3. Search for ingredients and optionally specify brand, quantity, and notes
4. Remove items you've run out of

### Discovering Recipes

1. Go to the **Recipes** tab
2. Use the search bar to find specific drinks
3. Filter by:
   - **Category** (Cocktail, Shot, etc.)
   - **Mood** (Cozy Fireside, Party Time, etc.)
   - **Flavor Profile** (Fruity, Bitter, Sweet, etc.)
4. Toggle **"Show only what I can make"** to see recipes using your inventory

### Random Drink Generator

1. From the **Home** page, click **Roll the Dice**
2. Get a random cocktail suggestion
3. Try something new!

### Favorites

1. Open any recipe
2. Click the ❤️ heart icon to add to favorites
3. View all favorites in the **Favorites** tab

### Custom Recipes

1. Navigate to **Custom Recipes**
2. Click **New Recipe**
3. Enter name, ingredients, and instructions
4. Save and share your creations!

## API Endpoints

### Users
- `GET /api/users` - Get all users
- `POST /api/users` - Create user
- `GET /api/users/:id` - Get user details

### Inventory
- `GET /api/inventory/user/:userId` - Get user's inventory
- `POST /api/inventory` - Add item to inventory
- `PUT /api/inventory/:id` - Update inventory item
- `DELETE /api/inventory/:id` - Remove from inventory

### Recipes
- `GET /api/recipes` - Get all recipes (with filters)
- `GET /api/recipes/:id` - Get recipe details
- `GET /api/recipes/makeable/:userId` - Get recipes user can make
- `GET /api/recipes/random` - Get random recipe

### Favorites
- `GET /api/favorites/user/:userId` - Get user's favorites
- `POST /api/favorites` - Add to favorites
- `DELETE /api/favorites/user/:userId/recipe/:recipeId` - Remove from favorites

### Custom Recipes
- `GET /api/custom-recipes/user/:userId` - Get user's custom recipes
- `POST /api/custom-recipes` - Create custom recipe
- `PUT /api/custom-recipes/:id` - Update custom recipe
- `DELETE /api/custom-recipes/:id` - Delete custom recipe

### CocktailDB Integration
- `POST /api/cocktaildb/import` - Import recipes from TheCocktailDB
- `GET /api/cocktaildb/search?name=...` - Search TheCocktailDB
- `GET /api/cocktaildb/random` - Get random cocktail from TheCocktailDB

## Contributing

This is a standalone application designed for personal use. Feel free to fork and modify for your own needs!

## License

MIT

## Credits

- Recipe data powered by [TheCocktailDB](https://www.thecocktaildb.com/)
- Icons by [Lucide](https://lucide.dev/)

## Troubleshooting

### Database Issues
If you encounter database errors:
```bash
rm prisma/dev.db
npm run prisma:migrate
npx tsx server/seed.ts
```

### Port Already in Use
If port 3000 or 3001 is already in use:
- Change `VITE_API_URL` in `.env`
- Change `PORT` in `.env`
- Update the proxy in `vite.config.ts`

### Recipes Not Showing
Make sure you've imported recipes:
1. Start the application
2. Go to Settings
3. Click "Import Recipes"

---

**Enjoy mixing! 🍹**
