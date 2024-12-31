
// Using native SQLite schema instead of Drizzle
export const SCHEMA = `
CREATE TABLE IF NOT EXISTS meals (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  meal_type TEXT NOT NULL,
  date DATETIME NOT NULL,
  type TEXT NOT NULL,
  components TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
`;
