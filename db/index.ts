import { drizzle } from "drizzle-orm/neon-serverless";
import { sql } from "drizzle-orm";
import ws from "ws";
import * as schema from "@db/schema";

// Connection state tracking and configuration
let connectionAttempts = 0;
const MAX_RETRIES = 30;  // Increased for longer wait time
const INITIAL_RETRY_DELAY = 10000; // 10 seconds initial delay
const MAX_RETRY_DELAY = 45000; // 45 seconds max delay
const MAX_CONNECTION_ATTEMPTS = 40;
const CONNECTION_TIMEOUT = 15000; // 15 seconds
const WARMUP_TIMEOUT = 600000; // 10 minutes for initial warmup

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

function calculateDelay(attempt: number): number {
  // Base delay with exponential backoff
  let baseDelay = Math.min(
    INITIAL_RETRY_DELAY * Math.pow(1.5, attempt),
    MAX_RETRY_DELAY
  );

  // Add jitter (±10%) to prevent thundering herd
  const jitter = baseDelay * (0.9 + Math.random() * 0.2);
  return Math.min(Math.floor(jitter), MAX_RETRY_DELAY);
}

export async function validateConnection(retries = MAX_RETRIES): Promise<boolean> {
  const startTime = Date.now();
  let lastError: Error | null = null;

  console.log('Starting database connection validation with extended timeout...');

  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      if (attempt > 0) {
        const delay = calculateDelay(attempt);
        console.log(`Retrying connection (attempt ${attempt + 1}/${retries}) after ${delay}ms delay...`);
        await new Promise(resolve => setTimeout(resolve, delay));
      }

      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error('Connection timeout')), CONNECTION_TIMEOUT);
      });

      const queryPromise = db.execute(sql`SELECT version()`);
      await Promise.race([queryPromise, timeoutPromise]);

      console.log('Database connection successful');
      connectionAttempts = 0; // Reset attempts on success
      return true;

    } catch (error: any) {
      lastError = error;
      connectionAttempts++;

      // Log detailed error information
      console.log('Database connection attempt failed:', {
        attempt: attempt + 1,
        error: error.message,
        connectionAttempts,
        timeElapsed: `${Math.floor((Date.now() - startTime) / 1000)}s`
      });

      if (connectionAttempts >= MAX_CONNECTION_ATTEMPTS) {
        throw new Error(`Maximum connection attempts (${MAX_CONNECTION_ATTEMPTS}) reached`);
      }

      // Special handling for endpoint disabled errors
      if (error.message.includes('endpoint is disabled')) {
        console.log('Endpoint is still warming up, continuing to retry...');
        continue;
      }

      if (attempt === retries - 1) {
        throw new Error(`Failed to connect after ${retries} attempts: ${error.message}`);
      }
    }
  }

  return false;
}

export async function checkDatabaseHealth(): Promise<{ 
  isHealthy: boolean; 
  error?: string;
  connectionStats: {
    attempts: number;
    maxAttempts: number;
    timeInWarmup?: number;
  };
}> {
  const startTime = Date.now();

  try {
    await validateConnection(1);
    return {
      isHealthy: true,
      connectionStats: {
        attempts: connectionAttempts,
        maxAttempts: MAX_CONNECTION_ATTEMPTS,
        timeInWarmup: Date.now() - startTime
      }
    };
  } catch (error: any) {
    return {
      isHealthy: false,
      error: error.message,
      connectionStats: {
        attempts: connectionAttempts,
        maxAttempts: MAX_CONNECTION_ATTEMPTS,
        timeInWarmup: Date.now() - startTime
      }
    };
  }
}