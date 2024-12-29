
import type { Config } from "drizzle-kit";

export default {
  schema: "./db/schema.ts",
  out: "./drizzle",
  driver: 'pg',
  dbCredentials: {
    host: process.env.DB_HOST || "0.0.0.0",
    user: process.env.DB_USER || "postgres",
    password: process.env.DB_PASSWORD || "postgres",
    database: process.env.DB_NAME || "mobilechatcraft",
    connectionString: process.env.DATABASE_URL
  },
  dialect: 'postgresql'
} satisfies Config;
