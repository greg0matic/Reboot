import { drizzle } from "drizzle-orm/neon-serverless";
import { sql } from "drizzle-orm";
import ws from "ws";
import * as schema from "@db/schema";

// Connection state tracking and configuration
let connectionAttempts = 0;
const MAX_RETRIES = 45;  // Increased for extended warmup period
const INITIAL_RETRY_DELAY = 20000; // 20 seconds initial delay
const MAX_RETRY_DELAY = 120000; // 2 minutes max delay
const MAX_CONNECTION_ATTEMPTS = 50;
const CONNECTION_TIMEOUT = 30000; // 30 seconds
const WARMUP_TIMEOUT = 600000; // 10 minutes for initial warmup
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

export const db = drizzle({
  connection: process.env.DATABASE_URL,
  schema,
  ws: ws,
});

// Helper to categorize errors with enhanced pattern matching
function categorizeError(error: Error): typeof ErrorCategories[keyof typeof ErrorCategories] {
  const message = error.message.toLowerCase();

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

function calculateDelay(category: typeof ErrorCategories[keyof typeof ErrorCategories], attempt: number, isWarmup: boolean): number {
  // Base delay starts higher and grows more slowly
  let baseDelay = Math.min(
    INITIAL_RETRY_DELAY * Math.pow(1.3, attempt), // Reduced exponential factor
    MAX_RETRY_DELAY
  );

  // Special handling for endpoint disabled during warmup
  if (isWarmup && category === ErrorCategories.ENDPOINT_DISABLED) {
    // Start with longer delays for endpoint disabled errors
    baseDelay = Math.max(baseDelay, 45000); // Minimum 45s delay
    // Increase delay more gradually
    baseDelay *= 1.2;
  }

  // Add jitter (±10%) to prevent thundering herd
  const jitter = baseDelay * (0.9 + Math.random() * 0.2);

  return Math.min(Math.floor(jitter), MAX_RETRY_DELAY);
}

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

export async function validateConnection(retries = MAX_RETRIES): Promise<boolean> {
  const startTime = Date.now();
  let lastError: Error | null = null;
  let consecutiveEndpointDisabled = 0;

  console.log('Starting database connection validation...', {
    maxRetries: retries,
    warmupTimeout: WARMUP_TIMEOUT / 1000 + 's',
    initialDelay: INITIAL_RETRY_DELAY / 1000 + 's'
  });

  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      if (attempt > 0) {
        const elapsedTime = Date.now() - startTime;
        const isWarmupPeriod = elapsedTime < WARMUP_TIMEOUT;
        const errorCategory = lastError ? categorizeError(lastError) : ErrorCategories.UNKNOWN;

        // Update consecutive endpoint disabled counter
        if (errorCategory === ErrorCategories.ENDPOINT_DISABLED) {
          consecutiveEndpointDisabled++;
        } else {
          consecutiveEndpointDisabled = 0;
        }

        const delay = calculateDelay(errorCategory, attempt, isWarmupPeriod);

        console.log('Connection attempt details:', {
          attempt: attempt + 1,
          totalAttempts: retries,
          elapsedTime: Math.floor(elapsedTime / 1000) + 's',
          delay: Math.floor(delay / 1000) + 's',
          errorCategory,
          consecutiveEndpointDisabled,
          isWarmupPeriod
        });

        await new Promise(resolve => setTimeout(resolve, delay));

        // More frequent cleanup during endpoint disabled errors
        if (consecutiveEndpointDisabled > 0 && attempt % 2 === 0) {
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
        totalElapsedTime: Math.floor((Date.now() - startTime) / 1000) + 's',
        consecutiveEndpointDisabled
      });

      return true;

    } catch (error: any) {
      lastError = error;
      connectionAttempts++;

      const errorCategory = categorizeError(error);
      const elapsedTime = Date.now() - startTime;
      const isWarmupPeriod = elapsedTime < WARMUP_TIMEOUT;

      console.error('Database connection error:', {
        attempt: attempt + 1,
        category: errorCategory,
        error: error.message,
        connectionAttempts,
        elapsedTime: Math.floor(elapsedTime / 1000) + 's',
        isWarmupPeriod,
        consecutiveEndpointDisabled
      });

      // Special handling for endpoint disabled during warmup
      if (isWarmupPeriod && errorCategory === ErrorCategories.ENDPOINT_DISABLED) {
        if (attempt < retries - 1) {
          console.log('Database endpoint disabled during warmup, continuing with extended delays...');
          continue;
        }
      }

      // Check maximum attempts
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
    await validateConnection(1);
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