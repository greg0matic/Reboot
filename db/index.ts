import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "@db/schema";

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

// Configure postgres client with proper SSL settings for Replit
const client = postgres(process.env.DATABASE_URL, {
  ssl: {
    rejectUnauthorized: false
  },
  max: 1,
  idle_timeout: 20,
  connect_timeout: 10
});

export const db = drizzle(client, { schema });

// Export for health checks (keeping this from original code as it's still relevant)
// Though, using the direct connection string in `db` above might make this redundant.  
// Consider removing this export if connection health is handled elsewhere.
//export { pool };