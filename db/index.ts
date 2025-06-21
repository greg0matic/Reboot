import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';
const { Pool } = pg;
import * as schema from './schema';
import {eq} from "drizzle-orm";

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

export const db = drizzle(pool, { schema });


export async function getMemoryByUserId(userId: string) {
  const result = await db
      .select()
      .from(schema.memoryTable)
      .where(eq(schema.memoryTable.userId, userId));

  // If userId is primary key, result will have max one item
  return result.length > 0 ? result[0].memory : '';
}
