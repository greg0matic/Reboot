import { db, validateConnection, checkDatabaseHealth } from "@db";
import { sql, QueryResult } from "drizzle-orm";

// Service state and configuration
const WARMUP_CONFIG = {
  INITIAL_DELAY: 5000,        // 5 seconds
  MAX_DELAY: 30000,          // 30 seconds
  MAX_ATTEMPTS: 20,          // Maximum connection attempts
  WARMUP_TIMEOUT: 180000,    // 3 minutes warmup period
  HEALTH_CHECK_INTERVAL: 10000, // 10 seconds between health checks
  CONNECTION_TIMEOUT: 30000   // 30 seconds connection timeout
};

class DatabaseService {
  private isWarmingUp = true;
  private lastHealthCheck = 0;
  private connectionAttempts = 0;
  private lastError: Error | null = null;

  constructor() {
    this.initialize();
  }

  private async initialize() {
    console.log('Initializing database service...');
    await this.validateConnection();
  }

  private calculateBackoff(attempt: number, isWarmup: boolean): number {
    // Base delay with exponential backoff
    const baseDelay = Math.min(
      WARMUP_CONFIG.INITIAL_DELAY * Math.pow(2, attempt),
      WARMUP_CONFIG.MAX_DELAY
    );

    // Add jitter (±25%) to prevent thundering herd
    const jitter = baseDelay * (0.75 + Math.random() * 0.5);

    // During warmup period, be more patient
    return isWarmup ? Math.min(jitter * 2, WARMUP_CONFIG.MAX_DELAY) : jitter;
  }

  async validateConnection(): Promise<boolean> {
    const startTime = Date.now();
    let attempt = 0;

    while (attempt < WARMUP_CONFIG.MAX_ATTEMPTS) {
      try {
        if (attempt > 0) {
          const elapsed = Date.now() - startTime;
          const isInWarmupPeriod = elapsed < WARMUP_CONFIG.WARMUP_TIMEOUT;
          const delay = this.calculateBackoff(attempt, isInWarmupPeriod);

          console.log(`Connection attempt ${attempt + 1}/${WARMUP_CONFIG.MAX_ATTEMPTS}:`, {
            elapsed: `${Math.floor(elapsed / 1000)}s`,
            delay: `${Math.floor(delay / 1000)}s`,
            isWarmup: isInWarmupPeriod
          });

          await new Promise(resolve => setTimeout(resolve, delay));
        }

        const health = await checkDatabaseHealth();

        if (health.isHealthy) {
          this.isWarmingUp = false;
          this.connectionAttempts = 0;
          this.lastError = null;
          console.log('Database connection validated successfully');
          return true;
        }

        // Track the attempt
        this.connectionAttempts++;
        this.lastError = new Error(health.error || 'Unknown error');

      } catch (error: any) {
        this.lastError = error;
        this.connectionAttempts++;
        console.error('Database connection error:', {
          attempt: attempt + 1,
          error: error.message,
          connectionAttempts: this.connectionAttempts
        });
      }

      attempt++;
    }

    throw new Error(`Failed to validate database connection after ${attempt} attempts`);
  }

  async isHealthy(): Promise<boolean> {
    try {
      const now = Date.now();

      // Only perform health check if enough time has passed
      if (now - this.lastHealthCheck < WARMUP_CONFIG.HEALTH_CHECK_INTERVAL) {
        return !this.isWarmingUp;
      }

      const health = await checkDatabaseHealth();
      this.lastHealthCheck = now;
      this.isWarmingUp = !health.isHealthy;

      return health.isHealthy;
    } catch (error) {
      console.error('Health check failed:', error);
      return false;
    }
  }

  async executeQuery<T extends Record<string, unknown>>(query: string): Promise<QueryResult<T>> {
    if (this.isWarmingUp) {
      throw new Error('Database is still warming up');
    }

    try {
      const result = await db.execute(sql.raw(query)) as QueryResult<T>;
      return result;
    } catch (error: any) {
      // If query fails, verify connection health
      const isHealthy = await this.isHealthy();
      if (!isHealthy) {
        this.isWarmingUp = true;
        throw new Error('Database connection lost during query execution');
      }
      throw error;
    }
  }

  getStatus() {
    return {
      isWarmingUp: this.isWarmingUp,
      lastHealthCheck: this.lastHealthCheck ? new Date(this.lastHealthCheck).toISOString() : null,
      connectionAttempts: this.connectionAttempts,
      lastError: this.lastError?.message
    };
  }
}

// Export singleton instance
export const databaseService = new DatabaseService();