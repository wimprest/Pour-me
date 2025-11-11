# Data Bundle Directory

This directory contains the pre-populated data bundle for Pour Me.

## For Distributors (You)

### Creating the Bundle

1. **Run the import** (one-time):
   ```bash
   npm run dev
   # Open http://localhost:3000
   # Go to Settings → Click "Import Recipes Once"
   # Wait 3-5 minutes for all recipes and images to download
   ```

2. **Export the bundle**:
   ```bash
   npm run export-bundle
   ```

   This creates `dist-bundle/pourme-data.zip` (~50-80MB) containing:
   - Complete SQLite database with 600+ recipes
   - All cocktail images
   - All ingredients data

3. **Include in releases**:
   - Copy `dist-bundle/pourme-data.zip` to `data/pourme-data.zip`
   - This file will be bundled with your app releases
   - Users never hit TheCocktailDB API!

## For End Users

If you received this app with a pre-populated bundle:

```bash
npm run setup:bundled
```

This will:
- Install dependencies
- Set up the database schema
- Extract and install the pre-populated data
- No internet connection to TheCocktailDB needed!

## Storage

- Database: ~2-5MB
- Images: ~50-80MB
- Total: ~55-85MB

This is smaller than most apps and ensures:
- ✅ Completely offline functionality
- ✅ Fast local performance
- ✅ Ethical use of TheCocktailDB's free tier
- ✅ No API rate limits for users
