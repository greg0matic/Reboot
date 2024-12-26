import { db, testConnection } from "@db";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import path from "path";

class DatabaseService {
  private isConnected = false;

  async initialize(): Promise<void> {
    console.log('Initializing SQLite database connection...');

    try {
      // Test the connection
      const connected = await testConnection();
      if (!connected) {
        throw new Error('SQLite database connection test failed');
      }

      // Mark as connected if test passed
      this.isConnected = true;
      console.log('SQLite database connection established successfully');

      // Run migrations if available
      const migrationsFolder = path.join(process.cwd(), 'migrations');
      try {
        await migrate(db, { migrationsFolder });
        console.log('Migrations completed successfully');
      } catch (error: any) {
        console.warn('No migrations found or error running migrations:', error.message);
      }

    } catch (error: any) {
      console.error('Database initialization failed:', error.message);
      throw new Error(`Failed to connect to SQLite database: ${error.message}`);
    }
  }

  async isHealthy(): Promise<boolean> {
    if (!this.isConnected) {
      return false;
    }

    try {
      return await testConnection();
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