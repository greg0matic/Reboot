import { drizzle } from "drizzle-orm/neon-serverless";
import { sql } from "drizzle-orm";
import ws from "ws";
import * as schema from "@db/schema";

// Connection state tracking and configuration
let connectionAttempts = 0;
const MAX_RETRIES = 15;  // Reduced for faster feedback
const INITIAL_RETRY_DELAY = 5000; // 5 seconds initial delay
const MAX_RETRY_DELAY = 30000; // 30 seconds max delay
const MAX_CONNECTION_ATTEMPTS = 20;
const CONNECTION_TIMEOUT = 10000; // 10 seconds
const WARMUP_TIMEOUT = 300000; // 5 minutes for initial warmup
const CLEANUP_TIMEOUT = 3000; // 3 seconds for cleanup operations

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

// Helper to categorize errors
function categorizeError(error: Error): string {
  const message = error.message.toLowerCase();
  if (message.includes('endpoint is disabled') || message.includes('console request failed')) {
    return 'endpoint_disabled';
  }
  return 'other';
}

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

  console.log('Starting database connection validation...');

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

      const queryPromise = db.execute(sql`SELECT 1`);
      await Promise.race([queryPromise, timeoutPromise]);

      console.log('Database connection successful');
      return true;

    } catch (error: any) {
      lastError = error;
      connectionAttempts++;

      console.error('Database connection error:', {
        attempt: attempt + 1,
        error: error.message,
        category: categorizeError(error),
        connectionAttempts
      });

      if (connectionAttempts >= MAX_CONNECTION_ATTEMPTS) {
        throw new Error(`Maximum connection attempts (${MAX_CONNECTION_ATTEMPTS}) reached`);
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
  };
}> {
  try {
    await validateConnection(1);
    return {
      isHealthy: true,
      connectionStats: {
        attempts: connectionAttempts,
        maxAttempts: MAX_CONNECTION_ATTEMPTS
      }
    };
  } catch (error: any) {
    return {
      isHealthy: false,
      error: error.message,
      connectionStats: {
        attempts: connectionAttempts,
        maxAttempts: MAX_CONNECTION_ATTEMPTS
      }
    };
  }
}