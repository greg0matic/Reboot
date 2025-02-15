import { db } from '../../db';

export const mealsService = {
  async createMeal(name: string, mealType: string, date: Date, type: string, components: any) {
    const componentsJson = Array.isArray(components) ? JSON.stringify(components) : components;
    console.log('Creating meal:', { name, mealType, date, type, componentsJson });

    const result = await db.query(
      'INSERT INTO meals (name, meal_type, date, type, components) VALUES ($1, $2, $3, $4, $5) RETURNING id',
      [name, mealType, date.toISOString(), type, componentsJson]
    );

    return result.rows[0].id;
  },

  async getMeals(startDate?: Date, endDate?: Date) {
    let query = 'SELECT * FROM meals';
    const params = [];
    
    if (startDate && endDate) {
      query += ' WHERE date >= $1 AND date <= $2';
      params.push(startDate.toISOString(), endDate.toISOString());
    }
    
    query += ' ORDER BY date DESC';
    const result = await db.query(query, params);
    return result.rows;
  },

  async getMealsByType(mealType: string) {
    const result = await db.query(
      'SELECT * FROM meals WHERE meal_type = $1 ORDER BY created_at DESC',
      [mealType]
    );
    return result.rows;
  }
};