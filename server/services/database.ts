import { db, validateConnection, checkDatabaseHealth } from "@db";
import { sql } from "drizzle-orm";

// Service state and configuration
const WARMUP_CONFIG = {
  INITIAL_DELAY: 15000,       // 15 seconds initial delay
  MAX_DELAY: 60000,          // 60 seconds max delay
  MAX_ATTEMPTS: 30,          // Maximum connection attempts
  WARMUP_TIMEOUT: 300000,    // 5 minutes warmup period
  HEALTH_CHECK_INTERVAL: 15000, // 15 seconds between health checks
  CONNECTION_TIMEOUT: 30000   // 30 seconds connection timeout
};

class DatabaseService {
  private isWarmingUp = true;
  private lastHealthCheck = 0;
  private connectionAttempts = 0;
  private lastError: Error | null = null;
  private consecutiveEndpointDisabled = 0;

  constructor() {
    this.initialize();
  }

  private async initialize() {
    console.log('Initializing database service...');
    await this.validateConnection();
  }

  private calculateBackoff(attempt: number, isInWarmup: boolean): number {
    // Base delay with exponential backoff
    let delay = Math.min(
      WARMUP_CONFIG.INITIAL_DELAY * Math.pow(1.5, attempt),
      WARMUP_CONFIG.MAX_DELAY
    );

    // Add jitter (±15%) to prevent thundering herd
    delay = delay * (0.85 + Math.random() * 0.3);

    // During warmup, be more patient with endpoint disabled errors
    if (isInWarmup && this.consecutiveEndpointDisabled > 0) {
      delay *= Math.min(1.5 + (this.consecutiveEndpointDisabled * 0.5), 3);
    }

    return Math.min(Math.floor(delay), WARMUP_CONFIG.MAX_DELAY);
  }

  private categorizeError(error: Error): string {
    const message = error.message.toLowerCase();
    if (message.includes('endpoint is disabled') || message.includes('console request failed')) {
      this.consecutiveEndpointDisabled++;
      return 'endpoint_disabled';
    }
    this.consecutiveEndpointDisabled = 0;
    return 'other';
  }

  async validateConnection(): Promise<boolean> {
    const startTime = Date.now();
    let attempt = 0;

    while (attempt < WARMUP_CONFIG.MAX_ATTEMPTS) {
      try {
        if (attempt > 0) {
          const elapsed = Date.now() - startTime;
          const isInWarmup = elapsed < WARMUP_CONFIG.WARMUP_TIMEOUT;
          const delay = this.calculateBackoff(attempt, isInWarmup);

          console.log('Connection attempt:', {
            attempt: attempt + 1,
            delay: `${Math.floor(delay / 1000)}s`,
            elapsed: `${Math.floor(elapsed / 1000)}s`,
            isWarmup: isInWarmup,
            consecutiveEndpointDisabled: this.consecutiveEndpointDisabled
          });

          await new Promise(resolve => setTimeout(resolve, delay));
        }

        const health = await checkDatabaseHealth();

        if (health.isHealthy) {
          this.isWarmingUp = false;
          this.connectionAttempts = 0;
          this.lastError = null;
          this.consecutiveEndpointDisabled = 0;
          console.log('Database connection validated successfully');
          return true;
        }

        // Track the attempt
        this.connectionAttempts++;
        this.lastError = new Error(health.error || 'Unknown error');
        this.categorizeError(this.lastError);

      } catch (error: any) {
        this.lastError = error;
        this.connectionAttempts++;
        this.categorizeError(error);

        console.error('Database connection error:', {
          attempt: attempt + 1,
          error: error.message,
          category: this.categorizeError(error),
          consecutiveEndpointDisabled: this.consecutiveEndpointDisabled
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

      if (health.isHealthy) {
        this.consecutiveEndpointDisabled = 0;
      }

      return health.isHealthy;
    } catch (error) {
      console.error('Health check failed:', error);
      return false;
    }
  }

  async executeQuery<T extends Record<string, unknown>>(query: string): Promise<T> {
    if (this.isWarmingUp) {
      throw new Error('Database is still warming up');
    }

    try {
      return await db.execute(sql.raw(query));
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
      consecutiveEndpointDisabled: this.consecutiveEndpointDisabled,
      lastError: this.lastError?.message
    };
  }
}

// Export singleton instance
export const databaseService = new DatabaseService();