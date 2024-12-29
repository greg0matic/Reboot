
import type { Config } from "drizzle-kit";

export default {
  schema: "./db/schema.ts",
  out: "./drizzle",
  driver: 'pg',
  dbCredentials: {
    host: process.env.REPLIT_DB_HOST || "",
    port: parseInt(process.env.REPLIT_DB_PORT || "5432"),
    user: process.env.REPLIT_DB_USER || "",
    password: process.env.REPLIT_DB_PASS || "",
    database: process.env.REPLIT_DB_NAME || "",
    ssl: true
  },
  dialect: 'postgresql'
} satisfies Config;
