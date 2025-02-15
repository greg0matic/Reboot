
import { db } from '../db';
import { meals } from '../db/schema';
import fs from 'fs';
import { MealComponentSchema } from '../shared/schema';

async function importData() {
  const data = JSON.parse(fs.readFileSync('data.json', 'utf8'));
  
  for (const meal of data) {
    try {
      // Validate components against schema
      const parsedComponents = JSON.parse(meal.components);
      MealComponentSchema.parse(parsedComponents);

      await db.insert(meals).values({
        userId: '1', // Default user ID
        name: meal.name,
        mealType: meal.meal_type,
        date: new Date(Date.parse(meal.date) || meal.date),
        type: meal.type,
        components: meal.components
      });
      console.log(`Imported: ${meal.name}`);
    } catch (error) {
      console.error(`Failed to import ${meal.name}:`, error);
    }
  }
}

importData().catch(console.error);
