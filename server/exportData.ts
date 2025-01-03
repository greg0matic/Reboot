
import { db } from '../db';
import fs from 'fs';

async function exportData() {
  return new Promise((resolve, reject) => {
    db.all('SELECT * FROM meals ORDER BY date DESC', [], (err, rows) => {
      if (err) {
        console.error('Export error:', err);
        reject(err);
        return;
      }
      
      const meals = rows.map(row => ({
        name: row.name,
        meal_type: row.meal_type,
        date: row.date,
        type: row.type,
        components: JSON.parse(row.components)
      }));

      fs.writeFileSync('exported_meals.json', JSON.stringify(meals, null, 2));
      console.log('Data exported to exported_meals.json');
      resolve(meals);
    });
  });
}

exportData().catch(console.error);
