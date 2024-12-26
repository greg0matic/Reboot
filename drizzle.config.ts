import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./db/schema.ts",
  driver: "better-sqlite3",
  dbCredentials: {
    url: "./sqlite.db"
  },
  out: "./migrations",
  verbose: true,
  strict: true
});