import { db } from "@db";
import { sql } from "drizzle-orm";

class DatabaseService {
  private isConnected = false;

  async initialize(): Promise<void> {
    console.log('Initializing database connection...');

    try {
      // Test connection with a simple query using SQLite syntax
      const result = await db.get(sql`SELECT 1 as test`);

      if (!result) {
        throw new Error('Database connection test failed');
      }

      this.isConnected = true;
      console.log('Database connection established successfully');
      return;
    } catch (error: any) {
      console.error('Database initialization failed:', error.message);
      throw new Error(`Failed to connect to database: ${error.message}`);
    }
  }

  async isHealthy(): Promise<boolean> {
    if (!this.isConnected) {
      return false;
    }

    try {
      const result = await db.get(sql`SELECT 1 as test`);
      return result !== undefined;
    } catch (error) {
      console.error('Health check failed:', error);
      return false;
    }
  }

  getStatus() {
    return {
      isConnected: this.isConnected,
      timestamp: new Date().toISOString()
    };
  }
}

// Export singleton instance
export const databaseService = new DatabaseService();