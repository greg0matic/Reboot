import { drizzle } from "drizzle-orm/neon-serverless";
import { sql } from "drizzle-orm";
import ws from "ws";
import * as schema from "@db/schema";

// Connection state tracking and configuration
let connectionAttempts = 0;
const MAX_RETRIES = 10;  // Increased for initial warmup period
const INITIAL_RETRY_DELAY = 2000; // 2 seconds
const MAX_RETRY_DELAY = 20000; // 20 seconds
const MAX_CONNECTION_ATTEMPTS = 15;
const CONNECTION_TIMEOUT = 30000; // 30 seconds
const WARMUP_TIMEOUT = 60000; // 60 seconds for initial warmup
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
  if (message.includes('endpoint is disabled')) return ErrorCategories.ENDPOINT_DISABLED;
  if (message.includes('connection refused')) return ErrorCategories.CONNECTION_REFUSED;
  if (message.includes('timeout')) return ErrorCategories.TIMEOUT;
  if (message.includes('too many clients')) return ErrorCategories.TOO_MANY_CLIENTS;
  return ErrorCategories.UNKNOWN;
}

// Enhanced delay calculation with progressive backoff for warmup period
function calculateDelay(category: typeof ErrorCategories[keyof typeof ErrorCategories], attempt: number): number {
  // Base delay with progressive backoff
  const baseDelay = Math.min(
    INITIAL_RETRY_DELAY * Math.pow(1.5, attempt),
    MAX_RETRY_DELAY
  );

  // Add jitter (±15%) to prevent thundering herd
  const jitter = baseDelay * (0.85 + Math.random() * 0.3);

  // Warmup-specific handling
  if (category === ErrorCategories.ENDPOINT_DISABLED) {
    // For disabled endpoint during warmup, use longer delays
    return Math.min(jitter * 2, MAX_RETRY_DELAY);
  }

  return Math.floor(jitter);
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
    // Non-blocking error - we continue even if cleanup fails
  }
}

// Enhanced connection validation with warmup handling
export async function validateConnection(retries = MAX_RETRIES): Promise<boolean> {
  const startTime = Date.now();

  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      if (attempt > 0) {
        const lastError = categorizeError(new Error('Previous attempt failed'));
        const delay = calculateDelay(lastError, attempt);

        // Enhanced logging for warmup period
        const elapsedTime = Date.now() - startTime;
        const isWarmupPeriod = elapsedTime < WARMUP_TIMEOUT;

        console.log(`Database connection attempt ${attempt + 1}/${retries}:`, {
          delay,
          elapsedTime,
          isWarmupPeriod,
          connectionAttempts,
          timestamp: new Date().toISOString()
        });

        await new Promise(resolve => setTimeout(resolve, delay));
        await cleanup();
      }

      // Connection attempt with timeout
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error('Connection timeout')), CONNECTION_TIMEOUT);
      });

      const queryPromise = db.execute(sql`SELECT NOW()`);
      await Promise.race([queryPromise, timeoutPromise]);

      console.log('Database connection successful:', {
        attempt: attempt + 1,
        totalAttempts: connectionAttempts + 1,
        elapsedTime: Date.now() - startTime,
        timestamp: new Date().toISOString()
      });

      connectionAttempts = 0; // Reset counter on success
      return true;

    } catch (error: any) {
      connectionAttempts++;
      const errorCategory = categorizeError(error);
      const elapsedTime = Date.now() - startTime;

      console.error('Database connection error:', {
        attempt: attempt + 1,
        category: errorCategory,
        error: error.message,
        connectionAttempts,
        elapsedTime,
        isWarmupPeriod: elapsedTime < WARMUP_TIMEOUT,
        timestamp: new Date().toISOString()
      });

      // Enhanced warmup period handling
      if (elapsedTime < WARMUP_TIMEOUT && errorCategory === ErrorCategories.ENDPOINT_DISABLED) {
        console.log('Database is in warmup period, implementing extended delay strategy...');
        continue;
      }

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

// Enhanced health check with warmup period awareness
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