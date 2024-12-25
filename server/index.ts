import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";
import { db, validateConnection, checkDatabaseHealth } from "@db";
import { Server } from 'http';
import net from 'net';

// Custom error types for better error handling
class DatabaseConnectionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DatabaseConnectionError';
  }
}

class ConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ConfigurationError';
  }
}

// Validate environment and connections
async function validateEnvironment() {
  log('Starting environment validation...');

  // Set defaults for non-critical variables
  process.env.NODE_ENV = process.env.NODE_ENV || 'development';

  // Check critical environment variables
  const criticalEnvVars = ['DATABASE_URL'];
  const warningEnvVars = ['SESSION_SECRET'];

  // Check critical variables (fail if missing)
  const missingCritical = criticalEnvVars.filter(varName => !process.env[varName]);
  if (missingCritical.length > 0) {
    throw new ConfigurationError(`Missing critical environment variables: ${missingCritical.join(', ')}`);
  }

  // Check warning variables (log warning if missing)
  const missingWarnings = warningEnvVars.filter(varName => !process.env[varName]);
  if (missingWarnings.length > 0) {
    log(`Warning: Missing recommended environment variables: ${missingWarnings.join(', ')}`);
    log('The application will continue but some features may be limited');
  }

  // Validate database connection with detailed error reporting
  log('Validating database connection...');
  try {
    const startTime = Date.now();
    const MAX_VALIDATION_TIME = 60000; // 60 seconds for initial validation

    // Create a timeout promise
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new DatabaseConnectionError('Database validation timed out')), MAX_VALIDATION_TIME);
    });

    // Create a validation promise
    const validationPromise = validateConnection();

    // Race between validation and timeout
    const isConnected = await Promise.race([validationPromise, timeoutPromise]);

    if (!isConnected) {
      throw new DatabaseConnectionError('Database connection validation failed');
    }

    const duration = Date.now() - startTime;
    log(`Database connection validated successfully in ${duration}ms`);

    // Additional health check with proper type handling
    const health = await checkDatabaseHealth();
    log('Database health check result:', JSON.stringify({
      isHealthy: health.isHealthy,
      error: health.error,
      lastAttempt: new Date(health.lastAttempt).toISOString(),
      connectionStats: health.connectionStats
    }));

  } catch (error: any) {
    log(`Database validation failed: ${error.message}`);
    throw new DatabaseConnectionError(`Database initialization failed: ${error.message}`);
  }
}

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Enhanced logging middleware
app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }

      log(logLine);
    }
  });

  next();
});

// Function to find an available port
const findAvailablePort = async (startPort: number, endPort: number): Promise<number> => {
  const isPortAvailable = (port: number): Promise<boolean> => {
    return new Promise((resolve) => {
      const testServer = net.createServer()
        .once('error', () => {
          resolve(false);
        })
        .once('listening', () => {
          testServer.close(() => resolve(true));
        });

      testServer.listen(port, '0.0.0.0');
    });
  };

  for (let port = startPort; port <= endPort; port++) {
    if (await isPortAvailable(port)) {
      return port;
    }
  }
  throw new Error(`No available ports found between ${startPort} and ${endPort}`);
};

// Enhanced cleanup function with logging
const cleanup = (server: Server, signal: string) => {
  log(`Received ${signal}, initiating graceful shutdown...`);

  const forceExit = setTimeout(() => {
    log('Forcing exit after timeout');
    process.exit(1);
  }, 5000);

  server.close(() => {
    clearTimeout(forceExit);
    log('Server closed successfully');
    process.exit(0);
  });
};

(async () => {
  try {
    log('Starting server initialization...');

    // Validate environment and wait for database warmup
    let retries = 3;
    while (retries > 0) {
      try {
        await validateEnvironment();
        break;
      } catch (error: any) {
        retries--;
        if (retries === 0) {
          throw error;
        }
        log(`Retrying environment validation (${retries} attempts remaining)...`);
        await new Promise(resolve => setTimeout(resolve, 5000));
      }
    }

    log('Environment validation completed');

    // Create server instance with async routes registration
    const server = await registerRoutes(app);

    // Error handling middleware with proper typing
    app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
      const status = err instanceof DatabaseConnectionError ? 503 
        : err instanceof ConfigurationError ? 500 
        : 500;
      const message = err.message || "Internal Server Error";
      log(`Error encountered: ${message}`);
      res.status(status).json({ message });
    });

    // Setup Vite in development
    if (process.env.NODE_ENV === "development") {
      await setupVite(app, server);
      log('Vite setup completed in development mode');
    } else {
      serveStatic(app);
      log('Static files setup completed in production mode');
    }

    // Find available port and start server
    const PREFERRED_PORT = 5000;
    const MAX_PORT = 5050;

    const port = await findAvailablePort(PREFERRED_PORT, MAX_PORT);
    log(`Found available port: ${port}`);

    server.listen(port, "0.0.0.0", () => {
      log(`Server started successfully on port ${port}`);
      if (port !== PREFERRED_PORT) {
        log(`Note: Using alternate port ${port} because port ${PREFERRED_PORT} was unavailable`);
      }
    });

    // Register cleanup handlers
    process.on('SIGTERM', () => cleanup(server, 'SIGTERM'));
    process.on('SIGINT', () => cleanup(server, 'SIGINT'));

    // Handle uncaught errors
    process.on('uncaughtException', (error) => {
      log(`Uncaught Exception: ${error.message}`);
      cleanup(server, 'uncaughtException');
    });

    process.on('unhandledRejection', (reason) => {
      log(`Unhandled Rejection: ${reason}`);
      cleanup(server, 'unhandledRejection');
    });

  } catch (error: any) {
    log(`Failed to start server: ${error.message}`);
    process.exit(1);
  }
})();