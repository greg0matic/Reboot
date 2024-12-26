import { drizzle } from "drizzle-orm/neon-serverless";
import { Pool } from "@neondatabase/serverless";
import * as schema from "@db/schema";

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

export const db = drizzle(pool, { schema });

// Simple connection test function
export async function testConnection() {
  try {
    const result = await pool.query('SELECT 1 as test');
    return result && result.rows[0]?.test === 1;
  } catch (error) {
    console.error('Database connection test failed:', error);
    return false;
  }
}