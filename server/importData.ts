
import { mealsService } from './services/database';
import fs from 'fs';

async function importData() {
  const data = JSON.parse(fs.readFileSync('data.json', 'utf8'));
  
  for (const meal of data) {
    try {
      await mealsService.createMeal(
        meal.name,
        meal.meal_type,
        new Date(meal.date),
        meal.type,
        JSON.stringify(meal.components)
      );
      console.log(`Imported: ${meal.name}`);
    } catch (error) {
      console.error(`Failed to import ${meal.name}:`, error);
    }
  }
}

importData().catch(console.error);
