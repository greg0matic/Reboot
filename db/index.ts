
import sqlite3 from 'sqlite3';
import { join } from 'path';
import { SCHEMA } from './schema';

const DB_PATH = join(process.cwd(), 'app.db');

// Enable verbose mode for better error reporting
sqlite3.verbose();

// Create database connection
const db = new sqlite3.Database(DB_PATH, sqlite3.OPEN_READWRITE | sqlite3.OPEN_CREATE, (err) => {
  if (err) {
    console.error('Database connection error:', err);
    process.exit(1);
  }
  console.log('Connected to SQLite database at:', DB_PATH);
});

// Initialize database synchronously
db.serialize(() => {
  try {
    // Create the meals table if it doesn't exist
    db.run(`
      CREATE TABLE IF NOT EXISTS meals (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        meal_type TEXT NOT NULL,
        date DATETIME NOT NULL,
        type TEXT NOT NULL,
        components TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `, (err) => {
      if (err) {
        console.error('Error creating table:', err);
      } else {
        console.log('Table ready');
      }
    });
  } catch (err) {
    console.error('Error in schema creation:', err);
  }

  // Add a test record
  db.run(`INSERT INTO meals (name, meal_type, date, type, components) 
          VALUES (?, ?, ?, ?, ?)`,
    ['Test Meal', 'lunch', new Date().toISOString(), 'regular', 'test components'],
    function(err) {
      if (err) {
        console.error('Error inserting test meal:', err);
      } else {
        console.log('Test meal inserted successfully');
        // Verify the table has records
        db.all('SELECT * FROM meals', [], (err, rows) => {
          if (err) {
            console.error('Error querying meals:', err);
          } else {
            console.log('Current meals in database:', rows);
          }
        });
      }
    }
  );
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
