import { drizzle } from "drizzle-orm/better-sqlite3";
import Database from "better-sqlite3";
import * as schema from "@db/schema";
import path from "path";
import fs from "fs";

// Ensure the database directory exists
const dbPath = path.join(process.cwd(), "sqlite.db");
const dbDir = path.dirname(dbPath);

if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const sqlite = new Database(dbPath);
export const db = drizzle(sqlite, { schema });

// Helper function to test database connection
export async function testConnection() {
  try {
    // Use synchronous SQLite query since better-sqlite3 is sync by default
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