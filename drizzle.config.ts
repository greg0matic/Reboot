import { defineConfig } from "drizzle-kit";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL environment variable is required");
}

const { PGHOST, PGDATABASE, PGUSER, PGPASSWORD, PGPORT } = process.env;

export default defineConfig({
  out: "./migrations",
  schema: "./db/schema.ts",
  dialect: "postgresql",
  dbCredentials: {
    host: PGHOST || '',
    database: PGDATABASE || '',
    user: PGUSER,
    password: PGPASSWORD,
    port: Number(PGPORT) || 5432,
    ssl: true
  },
  verbose: true,
  strict: true,
});