import { db, testConnection } from "@db";

class DatabaseService {
  private isConnected = false;
  private readonly MAX_RETRIES = 3;
  private readonly RETRY_DELAY = 1000; // 1 second

  async initialize(): Promise<void> {
    console.log('Initializing database connection...');

    for (let attempt = 1; attempt <= this.MAX_RETRIES; attempt++) {
      try {
        const connected = await testConnection();
        if (!connected) {
          throw new Error('Database connection test failed');
        }

        this.isConnected = true;
        console.log('Database connection established successfully');
        return;
      } catch (error: any) {
        console.error(`Database initialization attempt ${attempt}/${this.MAX_RETRIES} failed:`, error.message);

        if (attempt === this.MAX_RETRIES) {
          throw new Error(`Failed to connect to database after ${this.MAX_RETRIES} attempts`);
        }

        await new Promise(resolve => setTimeout(resolve, this.RETRY_DELAY));
      }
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
      timestamp: new Date().toISOString()
    };
  }
}

// Export singleton instance
export const databaseService = new DatabaseService();