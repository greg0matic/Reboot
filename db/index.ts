import { drizzle } from "drizzle-orm/neon-serverless";
import { sql } from "drizzle-orm";
import ws from "ws";
import * as schema from "@db/schema";

// Connection state tracking
let connectionAttempts = 0;
const MAX_RETRIES = 3;
const INITIAL_RETRY_DELAY = 1000; // 1 second
const MAX_RETRY_DELAY = 5000; // 5 seconds
const MAX_CONNECTION_ATTEMPTS = 5;
const CONNECTION_TIMEOUT = 30000; // 30 seconds

// Validate required environment variables
if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

// Configure database with connection pooling and better error handling
export const db = drizzle({
  connection: process.env.DATABASE_URL,
  schema,
  ws: ws,
});

// Export connection validation function with exponential backoff
export async function validateConnection(retries = MAX_RETRIES): Promise<boolean> {
  let delay = INITIAL_RETRY_DELAY;

  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      if (attempt > 0) {
        console.log(`Retrying database connection (attempt ${attempt + 1}/${retries})`);
        await new Promise(resolve => setTimeout(resolve, delay));
        delay = Math.min(delay * 2, MAX_RETRY_DELAY); // Exponential backoff with max delay
      }

      // Test connection with a simple query and timeout
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error('Connection timeout')), CONNECTION_TIMEOUT);
      });

      const queryPromise = db.execute(sql`SELECT NOW()`);
      await Promise.race([queryPromise, timeoutPromise]);

      console.log('Database connection successful:', {
        timestamp: new Date().toISOString(),
        attempt: attempt + 1
      });

      connectionAttempts = 0; // Reset counter on success
      return true;

    } catch (error: any) {
      connectionAttempts++;
      console.error('Database connection error:', {
        attempt: attempt + 1,
        error: error.message,
        timestamp: new Date().toISOString()
      });

      // Check for specific error conditions
      if (error.message.includes('endpoint is disabled')) {
        console.error('Database endpoint is disabled. Waiting for endpoint to become available...');
        // Add extra delay for endpoint disabled case
        await new Promise(resolve => setTimeout(resolve, 2000));
      } else if (error.message.includes('connection refused')) {
        console.error('Database connection refused. Please check if the database server is running and accessible.');
      } else if (error.message.includes('too many clients')) {
        console.error('Database connection pool is full. Waiting for available connections.');
        await new Promise(resolve => setTimeout(resolve, 1000)); // Wait a bit longer
      } else if (error.message === 'Connection timeout') {
        console.error('Database connection timed out. Will retry with increased timeout.');
      }

      // Check if we've hit the maximum number of consecutive failures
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

// Export health check function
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