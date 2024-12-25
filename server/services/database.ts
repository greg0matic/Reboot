import { db } from "@db";
import { sql } from "drizzle-orm";

// Service state and configuration
const WARMUP_CONFIG = {
  INITIAL_DELAY: 15000,        // 15 seconds initial delay
  MAX_DELAY: 45000,          // 45 seconds max delay
  MAX_ATTEMPTS: 12,          // Maximum connection attempts (reduced but with longer delays)
  WARMUP_TIMEOUT: 300000,    // 5 minutes warmup period
  HEALTH_CHECK_INTERVAL: 10000, // 10 seconds between health checks
  CONNECTION_TIMEOUT: 15000   // 15 seconds connection timeout
};

class DatabaseService {
  private isWarmingUp = true;
  private lastHealthCheck = 0;
  private connectionAttempts = 0;
  private lastError: Error | null = null;
  private consecutiveEndpointDisabled = 0;

  constructor() {
    console.log('Initializing database service with neon.tech configuration...');
    this.initialize();
  }

  private async initialize() {
    console.log('Starting database initialization with warmup handling...');
    await this.validateConnection();
  }

  private calculateBackoff(attempt: number): number {
    // For neon.tech, we want longer initial delays with slower backoff
    const baseDelay = Math.min(
      WARMUP_CONFIG.INITIAL_DELAY * Math.pow(1.3, attempt),
      WARMUP_CONFIG.MAX_DELAY
    );

    // Add jitter (±10%) to prevent thundering herd
    return Math.floor(baseDelay * (0.9 + Math.random() * 0.2));
  }

  private categorizeError(error: Error): 'endpoint_disabled' | 'other' {
    const message = error.message.toLowerCase();
    if (message.includes('endpoint is disabled') || message.includes('console request failed')) {
      this.consecutiveEndpointDisabled++;
      return 'endpoint_disabled';
    }
    this.consecutiveEndpointDisabled = 0;
    return 'other';
  }

  async validateConnection(): Promise<boolean> {
    console.log('Starting database connection validation with neon.tech warmup handling...');
    let attempt = 0;

    while (attempt < WARMUP_CONFIG.MAX_ATTEMPTS) {
      try {
        if (attempt > 0) {
          const delay = this.calculateBackoff(attempt);
          console.log(`Waiting for neon.tech endpoint (attempt ${attempt + 1}/${WARMUP_CONFIG.MAX_ATTEMPTS}, delay: ${delay}ms)...`);
          await new Promise(resolve => setTimeout(resolve, delay));
        }

        const timeoutPromise = new Promise((_, reject) => {
          setTimeout(() => reject(new Error('Connection timeout')), WARMUP_CONFIG.CONNECTION_TIMEOUT);
        });

        const queryPromise = db.execute(sql`SELECT 1`);
        await Promise.race([queryPromise, timeoutPromise]);

        this.isWarmingUp = false;
        this.connectionAttempts = 0;
        this.lastError = null;
        this.consecutiveEndpointDisabled = 0;
        console.log('Database connection validated successfully');
        return true;

      } catch (error: any) {
        this.lastError = error;
        this.connectionAttempts++;
        const errorType = this.categorizeError(error);

        console.log('Database connection attempt failed:', {
          attempt: attempt + 1,
          error: error.message,
          type: errorType,
          consecutiveEndpointDisabled: this.consecutiveEndpointDisabled
        });

        // For endpoint disabled errors, we want to continue trying
        if (errorType === 'endpoint_disabled' && attempt < WARMUP_CONFIG.MAX_ATTEMPTS - 1) {
          attempt++;
          continue;
        }

        if (this.connectionAttempts >= WARMUP_CONFIG.MAX_ATTEMPTS) {
          throw new Error(`Maximum connection attempts reached (${WARMUP_CONFIG.MAX_ATTEMPTS})`);
        }
      }
      attempt++;
    }

    throw new Error('Failed to validate database connection after maximum attempts');
  }

  async isHealthy(): Promise<boolean> {
    try {
      const now = Date.now();

      // Only perform health check if enough time has passed
      if (now - this.lastHealthCheck < WARMUP_CONFIG.HEALTH_CHECK_INTERVAL) {
        return !this.isWarmingUp;
      }

      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error('Health check timeout')), WARMUP_CONFIG.CONNECTION_TIMEOUT);
      });

      const queryPromise = db.execute(sql`SELECT 1`);
      await Promise.race([queryPromise, timeoutPromise]);

      this.lastHealthCheck = now;
      this.isWarmingUp = false;
      this.consecutiveEndpointDisabled = 0;

      return true;
    } catch (error: any) {
      console.error('Health check failed:', error.message);

      if (error.message.includes('endpoint is disabled')) {
        this.isWarmingUp = true;
        this.consecutiveEndpointDisabled++;
      }

      return false;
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