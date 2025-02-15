import { db } from '../../db';
import { meals } from '../../db/schema';
import { and, gte, lte, eq } from 'drizzle-orm';

export const mealsService = {
  async createMeal(name: string, mealType: string, date: Date, type: string, components: any) {
    const componentsJson = Array.isArray(components) ? JSON.stringify(components) : components;
    const result = await db.insert(meals).values({
      name,
      meal_type: mealType,
      date,
      type,
      components: componentsJson,
      user_id: 1 // Default user id
    }).returning();
    return result[0].id;
  },

  async getMeals(startDate?: Date, endDate?: Date) {
    if (startDate && endDate) {
      return await db.select().from(meals)
        .where(and(
          gte(meals.date, startDate),
          lte(meals.date, endDate)
        ))
        .orderBy(meals.date);
    }
    return await db.select().from(meals).orderBy(meals.date);
  },

  async getMealsByType(mealType: string) {
    return await db.select().from(meals)
      .where(eq(meals.meal_type, mealType))
      .orderBy(meals.created_at);
  }
};

const getMealsByDateRange = async (startDate: string, endDate: string) => {
  const meals = await db.select().from(meals).where(
    and(
      gte(meals.date, startDate),
      lte(meals.date, endDate)
    )
  );
  return meals;
};