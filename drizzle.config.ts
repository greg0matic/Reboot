import { defineConfig } from "drizzle-kit";
import type { Config } from "drizzle-kit";

export default defineConfig({
  schema: "./db/schema.ts",
  driver: "better-sqlite3",
  dbCredentials: {
    url: "./sqlite.db"
  },
  verbose: true,
  strict: true,
  out: "./migrations"
} satisfies Config);