import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "@db/schema";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL environment variable is required");
}

const client = postgres(process.env.DATABASE_URL);
export const db = drizzle(client, { schema });

// Helper function to test database connection
export async function testConnection() {
  try {
    const result = await client`SELECT 1 as test`;
    return Boolean(result && result[0] && result[0].test === 1);
  } catch (error) {
    console.error('Database connection test failed:', error);
    return false;
  }
}

// Ensure we close the database connection when the application exits
process.on('exit', () => {
  client.end();
});

process.on('SIGINT', () => {
  client.end();
  process.exit(0);
});

process.on('SIGTERM', () => {
  client.end();
  process.exit(0);
});