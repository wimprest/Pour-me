import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Seed Moods
  console.log('Creating moods...');
  const moods = [
    {
      name: 'Cozy Fireside',
      description: 'Warm, comforting drinks perfect for curling up by the fire',
      icon: '🔥',
    },
    {
      name: 'Spring Celebration',
      description: 'Light, refreshing cocktails to celebrate the season',
      icon: '🌸',
    },
    {
      name: 'Summer Vibes',
      description: 'Cool, tropical drinks for hot summer days',
      icon: '☀️',
    },
    {
      name: 'Autumn Harvest',
      description: 'Rich, spiced flavors reminiscent of fall',
      icon: '🍂',
    },
    {
      name: 'Winter Wonderland',
      description: 'Festive drinks to warm your soul',
      icon: '❄️',
    },
    {
      name: 'Party Time',
      description: 'Fun, energetic cocktails for celebrations',
      icon: '🎉',
    },
    {
      name: 'Romantic Evening',
      description: 'Elegant, sophisticated drinks for special occasions',
      icon: '💕',
    },
    {
      name: 'Chill & Relax',
      description: 'Easy-going cocktails for unwinding',
      icon: '😌',
    },
    {
      name: 'Brunch Buddies',
      description: 'Perfect morning and midday refreshers',
      icon: '🥂',
    },
    {
      name: 'Tiki Paradise',
      description: 'Exotic, tropical island vibes',
      icon: '🏝️',
    },
  ];

  for (const mood of moods) {
    await prisma.mood.upsert({
      where: { name: mood.name },
      update: {},
      create: mood,
    });
  }

  // Seed Flavor Profiles
  console.log('Creating flavor profiles...');
  const flavors = [
    {
      name: 'Fruity',
      description: 'Sweet and tart fruit flavors',
    },
    {
      name: 'Bitter',
      description: 'Complex, herbal bitterness',
    },
    {
      name: 'Sweet',
      description: 'Dessert-like sweetness',
    },
    {
      name: 'Candy',
      description: 'Fun, sugary candy flavors',
    },
    {
      name: 'Citrus',
      description: 'Bright, zesty citrus notes',
    },
    {
      name: 'Tropical',
      description: 'Exotic tropical fruits',
    },
    {
      name: 'Herbal',
      description: 'Fresh herbs and botanicals',
    },
    {
      name: 'Spicy',
      description: 'Warming spices and heat',
    },
    {
      name: 'Creamy',
      description: 'Rich, smooth cream flavors',
    },
    {
      name: 'Smoky',
      description: 'Deep, smoky undertones',
    },
    {
      name: 'Refreshing',
      description: 'Light, clean, and crisp',
    },
    {
      name: 'Bold',
      description: 'Strong, assertive flavors',
    },
  ];

  for (const flavor of flavors) {
    await prisma.flavorProfile.upsert({
      where: { name: flavor.name },
      update: {},
      create: flavor,
    });
  }

  console.log('✅ Seeding completed!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
