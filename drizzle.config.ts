
import type { Config } from "drizzle-kit";
import * as path from "path";

export default {
  schema: "./db/schema.ts",
  out: "./drizzle",
  driver: "better-sqlite3",
  dbCredentials: {
    url: path.resolve(process.cwd(), "sqlite.db")
  }
} satisfies Config;
