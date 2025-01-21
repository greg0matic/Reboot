import { defineConfig } from "drizzle-kit";
export default defineConfig({
  dialect: "postgresql",
  schema: "./db/schema.ts",
  out: "./drizzle",
  dbCredentials: {
    url: "postgresql://neondb_owner:AXnRT4Fui1kI@ep-blue-cloud-a6f2p9vb.us-west-2.aws.neon.tech/neondb?sslmode=require",
  }
});
