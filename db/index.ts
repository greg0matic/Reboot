
import sqlite3 from 'sqlite3';
import { join } from 'path';

const db = new sqlite3.Database(join(process.cwd(), 'app.db'));

// Create tables
db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS meals (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    meal_type TEXT NOT NULL CHECK(meal_type IN ('breakfast', 'lunch', 'dinner', 'dessert', 'snack', 'pre_workout', 'post_workout'))
  )`);
});

// Export functions
const database = {
  db,
  createMeal,
  getMeal,
  getAllMeals,
  updateMeal,
  deleteMeal
};

export default database;
