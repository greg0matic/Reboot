import { neon } from '@neondatabase/serverless';
import { drizzle } from "drizzle-orm/neon-http";
import ws from 'ws';
import * as schema from "@db/schema";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL environment variable is required");
}

// Create neon sql instance with WebSocket support
const sql = neon(process.env.DATABASE_URL, {
  webSocketConstructor: ws
});

// Create drizzle database instance
export const db = drizzle(sql, { schema });

// Simple connection test function
export async function testConnection() {
  try {
    const result = await sql`SELECT 1 as test`;
    return result && result[0]?.test === 1;
  } catch (error) {
    console.error('Database connection test failed:', error);
    return false;
  }
}