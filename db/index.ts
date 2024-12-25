import { drizzle } from "drizzle-orm/neon-serverless";
import { sql } from "drizzle-orm";
import ws from "ws";
import * as schema from "@db/schema";

// Connection state tracking and configuration
let connectionAttempts = 0;
const MAX_RETRIES = 30;  // Increased for extended warmup period
const INITIAL_RETRY_DELAY = 10000; // 10 seconds initial delay
const MAX_RETRY_DELAY = 60000; // 60 seconds max delay
const MAX_CONNECTION_ATTEMPTS = 35;
const CONNECTION_TIMEOUT = 30000; // 30 seconds
const WARMUP_TIMEOUT = 300000; // 5 minutes for initial warmup
const CLEANUP_TIMEOUT = 3000; // 3 seconds for cleanup operations

// Enhanced error categories with specific handling strategies
const ErrorCategories = {
  ENDPOINT_DISABLED: 'endpoint_disabled',
  CONNECTION_REFUSED: 'connection_refused',
  TIMEOUT: 'timeout',
  TOO_MANY_CLIENTS: 'too_many_clients',
  UNKNOWN: 'unknown'
} as const;

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

// Initialize database with enhanced warmup handling
export const db = drizzle({
  connection: process.env.DATABASE_URL,
  schema,
  ws: ws,
});

// Helper to categorize errors with enhanced pattern matching
function categorizeError(error: Error): typeof ErrorCategories[keyof typeof ErrorCategories] {
  const message = error.message.toLowerCase();

  // Enhanced error pattern matching
  if (message.includes('endpoint is disabled') || message.includes('console request failed')) {
    return ErrorCategories.ENDPOINT_DISABLED;
  }
  if (message.includes('connection refused') || message.includes('could not connect')) {
    return ErrorCategories.CONNECTION_REFUSED;
  }
  if (message.includes('timeout') || message.includes('timed out')) {
    return ErrorCategories.TIMEOUT;
  }
  if (message.includes('too many clients') || message.includes('too many connections')) {
    return ErrorCategories.TOO_MANY_CLIENTS;
  }
  return ErrorCategories.UNKNOWN;
}

// Enhanced delay calculation with progressive backoff and jitter
function calculateDelay(category: typeof ErrorCategories[keyof typeof ErrorCategories], attempt: number, isWarmup: boolean): number {
  // Base delay with progressive backoff
  let baseDelay = Math.min(
    INITIAL_RETRY_DELAY * Math.pow(1.5, attempt),
    MAX_RETRY_DELAY
  );

  // Warmup period multipliers
  if (isWarmup) {
    const warmupMultiplier = {
      [ErrorCategories.ENDPOINT_DISABLED]: 2.5,
      [ErrorCategories.TOO_MANY_CLIENTS]: 2,
      [ErrorCategories.TIMEOUT]: 2,
      [ErrorCategories.CONNECTION_REFUSED]: 1.5,
      [ErrorCategories.UNKNOWN]: 1.2
    };
    baseDelay *= warmupMultiplier[category];
  }

  // Add jitter (±15%) to prevent thundering herd
  const jitter = baseDelay * (0.85 + Math.random() * 0.3);

  return Math.min(Math.floor(jitter), MAX_RETRY_DELAY);
}

// Cleanup function with enhanced error handling
async function cleanup(): Promise<void> {
  try {
    await Promise.race([
      db.execute(sql`SELECT pg_terminate_backend(pid) 
        FROM pg_stat_activity 
        WHERE datname = current_database() 
        AND pid <> pg_backend_pid()`),
      new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Cleanup timeout')), CLEANUP_TIMEOUT)
      )
    ]);
  } catch (error) {
    console.warn('Cleanup operation failed:', error);
  }
}

// Enhanced connection validation with warmup handling
export async function validateConnection(retries = MAX_RETRIES): Promise<boolean> {
  const startTime = Date.now();
  let lastError: Error | null = null;
  let warmupRetryCount = 0;
  let consecutiveEndpointDisabled = 0;

  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      if (attempt > 0) {
        const elapsedTime = Date.now() - startTime;
        const isWarmupPeriod = elapsedTime < WARMUP_TIMEOUT;
        const errorCategory = lastError ? categorizeError(lastError) : ErrorCategories.UNKNOWN;

        // Calculate delay based on error type and warmup status
        const delay = calculateDelay(errorCategory, attempt, isWarmupPeriod);

        // Enhanced logging for warmup period
        if (isWarmupPeriod) {
          warmupRetryCount++;
          console.log('Warmup period connection attempt:', {
            warmupRetryCount,
            totalElapsedTime: Math.floor(elapsedTime / 1000) + 's',
            nextDelay: Math.floor(delay / 1000) + 's',
            errorCategory,
            consecutiveEndpointDisabled
          });
        }

        await new Promise(resolve => setTimeout(resolve, delay));

        // Periodic cleanup, more frequent during high endpoint disabled errors
        if (attempt % (consecutiveEndpointDisabled > 3 ? 2 : 3) === 0) {
          await cleanup();
        }
      }

      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error('Connection timeout')), CONNECTION_TIMEOUT);
      });

      const queryPromise = db.execute(sql`SELECT NOW()`);
      await Promise.race([queryPromise, timeoutPromise]);

      console.log('Database connection successful:', {
        attempt: attempt + 1,
        totalAttempts: connectionAttempts + 1,
        elapsedTime: Date.now() - startTime,
        warmupRetryCount,
        consecutiveEndpointDisabled,
        timestamp: new Date().toISOString()
      });

      // Reset counters on success
      connectionAttempts = 0;
      consecutiveEndpointDisabled = 0;
      return true;

    } catch (error: any) {
      lastError = error;
      connectionAttempts++;
      const errorCategory = categorizeError(error);

      // Track consecutive endpoint disabled errors
      if (errorCategory === ErrorCategories.ENDPOINT_DISABLED) {
        consecutiveEndpointDisabled++;
      } else {
        consecutiveEndpointDisabled = 0;
      }

      const elapsedTime = Date.now() - startTime;
      const isWarmupPeriod = elapsedTime < WARMUP_TIMEOUT;

      console.error('Database connection error:', {
        attempt: attempt + 1,
        category: errorCategory,
        error: error.message,
        connectionAttempts,
        elapsedTime,
        isWarmupPeriod,
        warmupRetryCount,
        consecutiveEndpointDisabled,
        timestamp: new Date().toISOString()
      });

      // Enhanced warmup period handling
      if (isWarmupPeriod && errorCategory === ErrorCategories.ENDPOINT_DISABLED) {
        console.log('Database endpoint is disabled, implementing extended warmup strategy...');
        if (attempt < retries - 1) continue;
      }

      // Fail fast conditions
      if (connectionAttempts >= MAX_CONNECTION_ATTEMPTS) {
        throw new Error(`Maximum connection attempts (${MAX_CONNECTION_ATTEMPTS}) reached. Database appears to be unavailable.`);
      }

      if (attempt === retries - 1) {
        throw new Error(`Failed to connect to database after ${retries} attempts: ${error.message}`);
      }
    }
  }

  return false;
}

// Enhanced health check with detailed diagnostics
export async function checkDatabaseHealth(): Promise<{ 
  isHealthy: boolean; 
  error?: string;
  lastAttempt: number;
  connectionStats: {
    attempts: number;
    maxAttempts: number;
  };
}> {
  try {
    await validateConnection(1); // Single attempt for health check
    return {
      isHealthy: true,
      lastAttempt: Date.now(),
      connectionStats: {
        attempts: connectionAttempts,
        maxAttempts: MAX_CONNECTION_ATTEMPTS
      }
    };
  } catch (error: any) {
    return {
      isHealthy: false,
      error: error.message,
      lastAttempt: Date.now(),
      connectionStats: {
        attempts: connectionAttempts,
        maxAttempts: MAX_CONNECTION_ATTEMPTS
      }
    };
  }
}