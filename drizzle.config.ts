
import type { Config } from "drizzle-kit";
import * as path from "path";

const config: Config = {
  schema: "./db/schema.ts",
  out: "./drizzle",
  driver: "better-sqlite3",
  dbCredentials: {
    url: "sqlite.db"
  },
  strict: true,
  verbose: true
};

export default config;
