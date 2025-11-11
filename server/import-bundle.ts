import { PrismaClient } from '@prisma/client';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import extract from 'extract-zip';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const prisma = new PrismaClient();

/**
 * Import a pre-populated data bundle
 * This avoids hitting TheCocktailDB API entirely
 */
async function importDataBundle(bundlePath?: string) {
  console.log('📥 Importing pre-populated data bundle...\n');

  try {
    // Default bundle path
    const defaultBundlePath = path.join(__dirname, '../data/pourme-data.zip');
    const zipPath = bundlePath || defaultBundlePath;

    if (!fs.existsSync(zipPath)) {
      console.error(`❌ Bundle not found at: ${zipPath}`);
      console.log('\nOptions:');
      console.log('1. Download the bundle from releases');
      console.log('2. Run the import yourself and create a bundle:');
      console.log('   - POST /api/cocktaildb/import (in the app)');
      console.log('   - npm run export-bundle');
      process.exit(1);
    }

    const bundleSize = (fs.statSync(zipPath).size / 1024 / 1024).toFixed(2);
    console.log(`✅ Found bundle (${bundleSize}MB)`);

    // Extract to temp directory
    const tempDir = path.join(__dirname, '../temp-bundle');
    if (fs.existsSync(tempDir)) {
      fs.rmSync(tempDir, { recursive: true });
    }
    fs.mkdirSync(tempDir, { recursive: true });

    console.log('\n🗜️  Extracting bundle...');
    await extract(zipPath, { dir: path.resolve(tempDir) });
    console.log('✅ Bundle extracted');

    // Copy database
    const dbSource = path.join(tempDir, 'cocktails.db');
    const dbDest = path.join(__dirname, '../prisma/dev.db');

    if (!fs.existsSync(dbSource)) {
      console.error('❌ Database not found in bundle');
      process.exit(1);
    }

    console.log('\n📋 Installing database...');

    // Backup existing database if it exists
    if (fs.existsSync(dbDest)) {
      const backupPath = `${dbDest}.backup.${Date.now()}`;
      fs.copyFileSync(dbDest, backupPath);
      console.log(`📦 Backed up existing database to: ${path.basename(backupPath)}`);
    }

    fs.copyFileSync(dbSource, dbDest);
    console.log('✅ Database installed');

    // Copy images
    const imagesSource = path.join(tempDir, 'images/drinks');
    const imagesDest = path.join(__dirname, '../public/images/drinks');

    if (!fs.existsSync(imagesSource)) {
      console.error('❌ Images not found in bundle');
      process.exit(1);
    }

    console.log('\n🖼️  Installing images...');

    // Create destination if needed
    if (!fs.existsSync(imagesDest)) {
      fs.mkdirSync(imagesDest, { recursive: true });
    }

    // Copy all images
    const imageFiles = fs.readdirSync(imagesSource);
    let copiedCount = 0;

    for (const file of imageFiles) {
      if (file === '.gitkeep') continue;
      fs.copyFileSync(
        path.join(imagesSource, file),
        path.join(imagesDest, file)
      );
      copiedCount++;
    }

    console.log(`✅ Installed ${copiedCount} images`);

    // Clean up temp directory
    fs.rmSync(tempDir, { recursive: true });

    // Verify installation
    console.log('\n🔍 Verifying installation...');
    const recipeCount = await prisma.recipe.count();
    const ingredientCount = await prisma.ingredient.count();

    console.log('\n✅ Installation complete!');
    console.log(`📊 Database contains:`);
    console.log(`   - ${recipeCount} cocktail recipes`);
    console.log(`   - ${ingredientCount} ingredients`);
    console.log(`   - ${copiedCount} images`);
    console.log(`\n🎉 Your app is ready to use - completely offline!`);

  } catch (error) {
    console.error('❌ Failed to import bundle:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

// Get bundle path from command line arg
const bundlePath = process.argv[2];
importDataBundle(bundlePath);
