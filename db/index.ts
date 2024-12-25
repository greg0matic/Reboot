import { drizzle } from "drizzle-orm/neon-serverless";
import ws from "ws";
import * as schema from "@db/schema";

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

export const db = drizzle({
  connection: process.env.DATABASE_URL,
  schema,
  ws: ws,
});

// Export for health checks (keeping this from original code as it's still relevant)
// Though, using the direct connection string in `db` above might make this redundant.  
// Consider removing this export if connection health is handled elsewhere.
//export { pool };