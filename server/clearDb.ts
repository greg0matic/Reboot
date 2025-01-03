
import { db } from '../db';

function clearDatabase() {
  return new Promise((resolve, reject) => {
    db.run('DELETE FROM meals', [], (err) => {
      if (err) {
        console.error('Error clearing database:', err);
        reject(err);
        return;
      }
      console.log('Database cleared successfully');
      resolve(true);
    });
  });
}

clearDatabase().catch(console.error);
