import { drizzle } from "drizzle-orm/neon-serverless";
import { sql } from "drizzle-orm";
import ws from "ws";
import * as schema from "@db/schema";

// Connection state tracking
let connectionAttempts = 0;
const MAX_RETRIES = 3;
const INITIAL_RETRY_DELAY = 1000;

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

// Configure database with better connection handling
export const db = drizzle({
  connection: process.env.DATABASE_URL,
  schema,
  ws: ws,
});

// Export connection validation function
export async function validateConnection(retries = MAX_RETRIES): Promise<boolean> {
  let delay = INITIAL_RETRY_DELAY;

  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      if (attempt > 0) {
        await new Promise(resolve => setTimeout(resolve, delay));
        delay *= 2; // Exponential backoff
      }

      // Test connection with a simple query
      await db.execute(sql`SELECT 1`);
      connectionAttempts = 0; // Reset on success
      return true;
    } catch (error: any) {
      connectionAttempts++;
      console.error(`Database connection attempt ${attempt + 1} failed:`, error.message);

      if (attempt === retries - 1) {
        throw new Error(`Failed to connect to database after ${retries} attempts: ${error.message}`);
      }
    }
  }

  return false;
}