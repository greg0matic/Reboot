import { drizzle } from "drizzle-orm/better-sqlite3";
import Database from "better-sqlite3";
import * as schema from "@db/schema";

// Create SQLite database file in the project directory
const sqlite = new Database("sqlite.db", {
  verbose: console.log // This will log all SQL queries
});

// Export the drizzle db instance with proper SQLite configuration
export const db = drizzle(sqlite, { schema });

// Simple connection test function
export async function testConnection() {
  try {
    const stmt = sqlite.prepare('SELECT 1 as test');
    const result = stmt.get();
    return result && result.test === 1;
  } catch (error) {
    console.error('Database connection test failed:', error);
    return false;
  }
}

// Ensure we close the database connection when the application exits
process.on('exit', () => {
  sqlite.close();
});