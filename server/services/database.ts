import { db } from "@db";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import path from "path";

class DatabaseService {
  private isConnected = false;

  async initialize(): Promise<void> {
    console.log('Initializing SQLite database connection...');

    try {
      // Initialize the database schema
      const migrationsFolder = path.join(process.cwd(), 'migrations');
      try {
        await migrate(db, { migrationsFolder });
        console.log('Migrations completed successfully');
      } catch (error: any) {
        // Only log a warning for missing migrations, don't treat it as an error
        if (error.message.includes('not found')) {
          console.log('No migrations found, skipping migration step');
        } else {
          throw error;
        }
      }

      // Mark as connected since SQLite is file-based
      this.isConnected = true;
      console.log('SQLite database connection established successfully');

    } catch (error: any) {
      console.error('Database initialization failed:', error.message);
      throw new Error(`Failed to initialize SQLite database: ${error.message}`);
    }
  }

  async isHealthy(): Promise<boolean> {
    if (!this.isConnected) {
      return false;
    }

    try {
      // Simple query to test database connection
      const result = db.run('SELECT 1 as test');
      return true;
    } catch (error) {
      console.error('Health check failed:', error);
      return false;
    }
  }

  getStatus() {
    return {
      isConnected: this.isConnected,
      type: 'sqlite',
      path: path.join(process.cwd(), 'sqlite.db'),
      timestamp: new Date().toISOString()
    };
  }
}

// Export singleton instance
export const databaseService = new DatabaseService();