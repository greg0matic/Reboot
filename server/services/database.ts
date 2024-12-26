import { db } from "@db";
import { sql } from "drizzle-orm";

// Service state and configuration
const WARMUP_CONFIG = {
  INITIAL_RETRY_DELAY: 2000,     // 2 seconds initial delay
  MAX_RETRY_DELAY: 10000,        // 10 seconds max delay
  MAX_ATTEMPTS: 10,              // Maximum connection attempts
  HEALTH_CHECK_INTERVAL: 5000,   // 5 seconds between health checks
  CONNECTION_TIMEOUT: 5000       // 5 seconds connection timeout
};

class DatabaseService {
  private isWarmingUp = true;
  private lastHealthCheck = 0;
  private connectionAttempts = 0;
  private lastError: Error | null = null;
  private isInitialized = false;

  constructor() {
    console.log('Initializing database service...');
  }

  private calculateBackoff(attempt: number): number {
    const delay = Math.min(
      WARMUP_CONFIG.INITIAL_RETRY_DELAY * Math.pow(2, attempt),
      WARMUP_CONFIG.MAX_RETRY_DELAY
    );
    // Add jitter to prevent thundering herd
    return Math.floor(delay * (0.75 + Math.random() * 0.5));
  }

  async initialize(): Promise<void> {
    if (this.isInitialized) {
      return;
    }

    console.log('Starting database initialization...');

    while (this.connectionAttempts < WARMUP_CONFIG.MAX_ATTEMPTS) {
      try {
        if (this.connectionAttempts > 0) {
          const delay = this.calculateBackoff(this.connectionAttempts);
          console.log(`Retrying connection in ${delay}ms (attempt ${this.connectionAttempts + 1}/${WARMUP_CONFIG.MAX_ATTEMPTS})...`);
          await new Promise(resolve => setTimeout(resolve, delay));
        }

        await this.validateConnection();
        this.isInitialized = true;
        this.isWarmingUp = false;
        this.lastError = null;
        console.log('Database service initialized successfully');
        return;

      } catch (error: any) {
        this.lastError = error;
        console.error(`Database initialization attempt ${this.connectionAttempts + 1} failed:`, error.message);
        this.connectionAttempts++;
      }
    }

    const errorMsg = `Failed to initialize database service after ${WARMUP_CONFIG.MAX_ATTEMPTS} attempts. Last error: ${this.lastError?.message}`;
    console.error(errorMsg);
    throw new Error(errorMsg);
  }

  async validateConnection(): Promise<boolean> {
    try {
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error('Connection timeout')), WARMUP_CONFIG.CONNECTION_TIMEOUT);
      });

      const queryPromise = db.execute(sql`SELECT 1`);
      await Promise.race([queryPromise, timeoutPromise]);
      return true;

    } catch (error: any) {
      console.error('Database connection validation failed:', error.message);
      throw error;
    }
  }

  async isHealthy(): Promise<boolean> {
    if (!this.isInitialized) {
      return false;
    }

    try {
      const now = Date.now();
      if (now - this.lastHealthCheck < WARMUP_CONFIG.HEALTH_CHECK_INTERVAL) {
        return !this.isWarmingUp;
      }

      await this.validateConnection();
      this.lastHealthCheck = now;
      this.isWarmingUp = false;
      return true;

    } catch (error: any) {
      console.error('Health check failed:', error.message);
      return false;
    }
  }

  getStatus() {
    return {
      isWarmingUp: this.isWarmingUp,
      isInitialized: this.isInitialized,
      lastHealthCheck: this.lastHealthCheck ? new Date(this.lastHealthCheck).toISOString() : null,
      connectionAttempts: this.connectionAttempts,
      lastError: this.lastError?.message
    };
  }
}

// Export singleton instance
export const databaseService = new DatabaseService();