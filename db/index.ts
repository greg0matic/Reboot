
import { drizzle } from 'drizzle-orm/better-sqlite3';
import Database from 'better-sqlite3';
import * as path from 'path';
import * as schema from './schema';

const sqlite = new Database(path.resolve(process.cwd(), 'sqlite.db'));
export const db = drizzle(sqlite, { schema });
