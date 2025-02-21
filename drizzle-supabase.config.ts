import { defineConfig } from "drizzle-kit";
export default defineConfig({
  dialect: "postgresql",
  schema: "./db/schema.ts",
  out: "./drizzle",
  dbCredentials: {
    // url: "postgresql://postgres:gBVbIaYCWi94GuyC@db.liihzcjloeyojdzhyfjw.supabase.co:5432/postgres"
    url: "postgresql://postgres.liihzcjloeyojdzhyfjw:gBVbIaYCWi94GuyC@aws-0-us-east-1.pooler.supabase.com:6543/postgres",
    // url: "postgresql://postgres.liihzcjloeyojdzhyfjw:gBVbIaYCWi94GuyC@aws-0-us-east-1.pooler.supabase.com:5432/postgres"
  }
});


