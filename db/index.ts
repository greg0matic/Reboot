
import sqlite3 from 'sqlite3';
import { join } from 'path';

const DB_PATH = join(process.cwd(), 'app.db');

// Enable verbose mode for better error reporting
sqlite3.verbose();

// Create database connection
const db = new sqlite3.Database(DB_PATH, (err) => {
  if (err) {
    console.error('Database connection error:', err);
    process.exit(1);
  }
  console.log('Connected to SQLite database');
});

// Initialize database schema
db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS meals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      meal_type TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `, (err) => {
    if (err) {
      console.error('Error creating meals table:', err);
    } else {
      console.log('Meals table ready');
    }
  });
});

// Basic CRUD operations
export const createMeal = (name: string, mealType: string): Promise<number> => {
  return new Promise((resolve, reject) => {
    const sql = 'INSERT INTO meals (name, meal_type) VALUES (?, ?)';
    db.run(sql, [name, mealType], function(err) {
      if (err) reject(err);
      else resolve(this.lastID);
    });
  });
};

export const getMeal = (id: number): Promise<any> => {
  return new Promise((resolve, reject) => {
    db.get('SELECT * FROM meals WHERE id = ?', [id], (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
};

export { db };
