# Pour Me - Distribution Guide

This guide explains how to distribute Pour Me with pre-populated data so your users never need to hit TheCocktailDB's API.

## Why Pre-Populate?

- **Ethical**: Respects TheCocktailDB's free API tier
- **Fast**: Users get instant access without 5-minute import
- **Offline**: Works immediately without internet
- **Professional**: Polished out-of-box experience

## Distribution Workflow

### Step 1: Create the Data Bundle (One-Time)

You only need to do this once:

1. **Clone and setup**:
   ```bash
   git clone <your-repo>
   cd Pour-me
   npm install
   npm run setup
   ```

2. **Import all recipes and images**:
   ```bash
   npm run dev
   ```
   - Open http://localhost:3000
   - Go to Settings
   - Click "Import Recipes Once"
   - Wait 3-5 minutes (downloads 600+ recipes + images)
   - Verify recipes appear in the app

3. **Export the bundle**:
   ```bash
   npm run export-bundle
   ```

   This creates `dist-bundle/pourme-data.zip` (~55-85MB)

4. **Move to data directory** (for distribution):
   ```bash
   mkdir -p data
   cp dist-bundle/pourme-data.zip data/pourme-data.zip
   ```

### Step 2: Prepare for Distribution

#### Option A: Include in Git (Simple)

If your repository is private or for limited distribution:

```bash
# Add the bundle to git
git add data/pourme-data.zip
git commit -m "Add pre-populated data bundle"
git push
```

**Pros**: Simple, everything in one repo
**Cons**: Repo size increases by ~55-85MB

#### Option B: External Download (Recommended for Public Repos)

For public repos, host the bundle separately:

1. **Upload bundle to file hosting**:
   - GitHub Releases (recommended for GitHub repos)
   - Dropbox, Google Drive, or AWS S3
   - Your own server

2. **Update setup instructions** to download first:
   ```bash
   # User downloads bundle from your release page
   curl -L -o data/pourme-data.zip <your-release-url>
   npm run setup:bundled
   ```

### Step 3: Build Releases

#### Desktop (Electron)

```bash
# Ensure bundle is in data/ directory
npm run build
npm run build:server
npm run electron:build
```

The Electron build will automatically include:
- `data/pourme-data.zip` in the app package
- On first run, it extracts to the local database

#### Mobile (iOS/Android)

```bash
# Ensure bundle is in data/ directory
npm run build
npx cap sync
```

Build through Xcode (iOS) or Android Studio (Android).

## User Installation

### With Pre-Populated Bundle

Users run a single command:

```bash
npm run setup:bundled
```

This:
1. Installs dependencies
2. Generates Prisma client
3. Runs migrations
4. Extracts the bundle
5. Installs database + images

**Result**: App ready in ~1-2 minutes, no API calls!

### Without Bundle (Manual Import)

If users don't have the bundle:

```bash
npm run setup
npm run dev
# Visit Settings → Import Recipes Once
```

**Result**: App ready in ~5-7 minutes, hits API once.

## Updating the Bundle

When TheCocktailDB adds new recipes:

1. Delete old bundle: `rm data/pourme-data.zip`
2. Re-run import in the app (Settings → Import)
3. Export new bundle: `npm run export-bundle`
4. Copy to data folder
5. Release new version

## Distribution Checklist

- [ ] Created bundle: `npm run export-bundle`
- [ ] Verified bundle size (~55-85MB is normal)
- [ ] Tested import: `npm run import-bundle`
- [ ] Verified recipes appear in app
- [ ] Verified images load correctly
- [ ] Decided on distribution method (Git vs. External)
- [ ] Updated README with user instructions
- [ ] Tested clean installation
- [ ] Built and tested platform-specific releases

## Size Expectations

- **Bundle size**: 55-85MB compressed
- **Extracted size**: 60-100MB
- **Database**: ~2-5MB
- **Images**: ~50-80MB

This is very reasonable for a modern application!

## Troubleshooting

### Bundle creation fails
- Ensure you ran the import in the app first
- Check that `prisma/dev.db` exists
- Check that `public/images/drinks/` has images

### Bundle import fails
- Verify `data/pourme-data.zip` exists
- Check disk space (need ~100MB free)
- Try manual extraction and inspect contents

### Images not appearing
- Check Express static server is running
- Verify images in `public/images/drinks/`
- Check browser console for 404 errors

## Questions?

- **Do users need internet?** No, after installation everything is local
- **Can I sell this app?** Yes, if you have TheCocktailDB's commercial license
- **Do I need to update?** Only if you want new recipes from TheCocktailDB
- **Is this legal?** Yes, this is the intended use case for TheCocktailDB
