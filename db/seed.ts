
import { db } from './index';
import { meals } from './schema';
import { mealFixtures } from './fixtures';

async function seed() {
  try {
    console.log('Seeding database...');
    
    // Truncate tables
    await db.delete(meals);

    // Insert fixtures
    for (const fixture of mealFixtures) {
      await db.insert(meals).values(fixture);
    }

    console.log('Database seeded successfully');
    process.exit(0);
  } catch (error) {
    console.error('Seeding failed:', error);
    process.exit(1);
  }
}

seed();
