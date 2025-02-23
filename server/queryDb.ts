
import { db } from "../db";
import { consumedTable } from "../db/schema";
import { eq } from "drizzle-orm";

async function queryDb() {
  try {
    // Example: Query all consumed meals
    const meals = await db.select().from(consumedTable);
    console.log('All meals:', meals);

    // Example: Query meals by type
    const breakfastMeals = await db.select()
      .from(consumedTable)
      .where(eq(consumedTable.mealType, 'breakfast'));
    console.log('Breakfast meals:', breakfastMeals);

  } catch (error) {
    console.error('Query error:', error);
  }
}

queryDb();
