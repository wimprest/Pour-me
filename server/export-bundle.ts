import { PrismaClient } from '@prisma/client';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import archiver from 'archiver';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const prisma = new PrismaClient();

/**
 * Export the database and images as a distributable bundle
 * This bundle can be included in releases so users never hit TheCocktailDB API
 */
async function exportDataBundle() {
  console.log('📦 Creating data bundle for distribution...\n');

  try {
    // Check if we have recipes
    const recipeCount = await prisma.recipe.count();

    if (recipeCount === 0) {
      console.error('❌ No recipes found in database!');
      console.log('   Run the import first: POST /api/cocktaildb/import');
      process.exit(1);
    }

    console.log(`✅ Found ${recipeCount} recipes in database`);

    // Check if images exist
    const imagesDir = path.join(__dirname, '../public/images/drinks');
    if (!fs.existsSync(imagesDir)) {
      console.error('❌ Images directory not found!');
      console.log('   Run the import first to download images');
      process.exit(1);
    }

    const imageFiles = fs.readdirSync(imagesDir).filter(f => f !== '.gitkeep');
    console.log(`✅ Found ${imageFiles.length} cocktail images`);

    // Create bundle directory
    const bundleDir = path.join(__dirname, '../dist-bundle');
    if (!fs.existsSync(bundleDir)) {
      fs.mkdirSync(bundleDir, { recursive: true });
    }

    // Copy database
    const dbSource = path.join(__dirname, '../prisma/dev.db');
    const dbDest = path.join(bundleDir, 'cocktails.db');

    if (!fs.existsSync(dbSource)) {
      console.error('❌ Database file not found at:', dbSource);
      process.exit(1);
    }

    console.log('\n📋 Copying database...');
    fs.copyFileSync(dbSource, dbDest);
    const dbSize = (fs.statSync(dbDest).size / 1024 / 1024).toFixed(2);
    console.log(`✅ Database copied (${dbSize}MB)`);

    // Create zip with database and images
    console.log('\n🗜️  Creating compressed bundle...');
    const output = fs.createWriteStream(path.join(bundleDir, 'pourme-data.zip'));
    const archive = archiver('zip', { zlib: { level: 9 } });

    archive.pipe(output);

    // Add database
    archive.file(dbDest, { name: 'cocktails.db' });

    // Add images
    archive.directory(imagesDir, 'images/drinks');

    await archive.finalize();

    await new Promise<void>((resolve, reject) => {
      output.on('close', () => resolve());
      output.on('error', reject);
    });

    const bundleSize = (archive.pointer() / 1024 / 1024).toFixed(2);

    console.log('\n✅ Bundle created successfully!');
    console.log(`📦 Location: ${path.join(bundleDir, 'pourme-data.zip')}`);
    console.log(`💾 Size: ${bundleSize}MB`);
    console.log(`\n📝 Bundle contents:`);
    console.log(`   - ${recipeCount} cocktail recipes`);
    console.log(`   - ${imageFiles.length} images`);
    console.log(`   - Database: ${dbSize}MB`);
    console.log(`\n🚀 You can now distribute this bundle with your app!`);
    console.log(`   Users will never need to hit TheCocktailDB API.`);

  } catch (error) {
    console.error('❌ Failed to create bundle:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

exportDataBundle();
