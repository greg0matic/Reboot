
import sqlite3 from 'sqlite3';
import { join } from 'path';

const DB_PATH = join(process.cwd(), 'app.db');
sqlite3.verbose();

const db = new sqlite3.Database(DB_PATH, sqlite3.OPEN_READWRITE | sqlite3.OPEN_CREATE, (err) => {
  if (err) {
    console.error('Database connection error:', err);
    process.exit(1);
  }
  console.log('Connected to SQLite database at:', DB_PATH);
});

// Initialize database
db.serialize(() => {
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
      console.error('Error creating meals table:', err);
      process.exit(1);
    } else {
      console.log('Meals table creation successful');
      // Verify table exists and structure
      db.all("SELECT sql FROM sqlite_master WHERE type='table' AND name='meals'", (err, rows) => {
        if (err) {
          console.error('Error verifying table:', err);
          process.exit(1);
        }
        console.log('Table structure:', rows);
        
        // Test insert
        const testData = {
          name: 'Healthy Lunch',
          meal_type: 'lunch',
          date: new Date().toISOString(),
          type: 'saved',
          components: JSON.stringify([{
            name: 'Grilled Chicken Breast',
            description: '6 oz portion',
            metrics: {
              calories: 180,
              fat_g: 4,
              protein_g: 36,
              carbs_g: 0
            },
            context: {
              meal_type: 'lunch'
            }
          }])
        };
        
        db.run(
          'INSERT INTO meals (name, meal_type, date, type, components) VALUES (?, ?, ?, ?, ?)',
          [testData.name, testData.meal_type, testData.date, testData.type, testData.components],
          function(err) {
            if (err) {
              console.error('Test insert failed:', err);
            } else {
              console.log('Test insert successful, id:', this.lastID);
            }
          }
        );
      });
    }
  });
});

export { db };
