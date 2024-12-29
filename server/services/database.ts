
import { db } from '../../db';

export const mealsService = {
  async createMeal(name: string, mealType: string, date: Date, type: string, components: any) {
    const componentsJson = typeof components === 'string' ? components : JSON.stringify(components);
    console.log('Creating meal:', { name, mealType, date, type, componentsJson });
    
    return new Promise((resolve, reject) => {
      db.run(
        'INSERT INTO meals (name, meal_type, date, type, components) VALUES (?, ?, ?, ?, ?)',
        [name, mealType, date.toISOString(), type, componentsJson],
        function(err) {
          if (err) {
            console.error('Database error:', err);
            reject(err);
          } else {
            console.log('Meal created with ID:', this.lastID);
            resolve(this.lastID);
          }
        }
      );
    });
  },

  async getMeals() {
    return new Promise((resolve, reject) => {
      db.all('SELECT * FROM meals ORDER BY created_at DESC', [], (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
  },

  async getMealsByType(mealType: string) {
    return new Promise((resolve, reject) => {
      db.all(
        'SELECT * FROM meals WHERE meal_type = ? ORDER BY created_at DESC',
        [mealType],
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows);
        }
      );
    });
  }
};
