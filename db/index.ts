import { drizzle } from "drizzle-orm/better-sqlite3";
import Database from "better-sqlite3";
import * as schema from "@db/schema";

// Create SQLite database file
const sqlite = new Database("sqlite.db");

export const db = drizzle(sqlite, { schema });

// Export raw sqlite instance for direct queries when needed
export const rawDb = sqlite;

// Helper function to test database connection
export async function testConnection() {
  try {
    const result = sqlite.prepare('SELECT 1 as test').get();
    return Boolean(result && result.test === 1);
  } catch (error) {
    console.error('Database connection test failed:', error);
    return false;
  }
}

// Ensure we close the database connection when the application exits
process.on('exit', () => {
  sqlite.close();
});

process.on('SIGINT', () => {
  sqlite.close();
  process.exit(0);
});

process.on('SIGTERM', () => {
  sqlite.close();
  process.exit(0);
});