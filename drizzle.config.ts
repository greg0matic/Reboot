import { defineConfig } from "drizzle-kit";
import path from "path";

export default defineConfig({
  schema: "./db/schema.ts",
  out: "./migrations",
  dialect: "sqlite",
  dbCredentials: {
    url: path.join(process.cwd(), "sqlite.db"),
  },
  verbose: true,
  strict: true,
});