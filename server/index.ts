import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";
import { databaseService } from "./services/database";
import path from "path";
import fs from "fs";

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

// Initialize database in background
async function initializeDatabaseInBackground() {
  while (true) {
    try {
      const isHealthy = await databaseService.isHealthy();
      if (isHealthy) {
        log('Database connection established successfully');
        return true;
      }
      log('Database not ready, retrying in background...');
      await new Promise(resolve => setTimeout(resolve, 5000));
    } catch (error: any) {
      log(`Database initialization attempt failed: ${error.message}`);
      await new Promise(resolve => setTimeout(resolve, 5000));
    }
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

// Clean shutdown handler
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

import { Server } from 'http';
import net from 'net';

(async () => {
  try {
    log('Starting server initialization...');

    if (!process.env.DATABASE_URL) {
      throw new ConfigurationError('Missing DATABASE_URL environment variable');
    }

    // Start database initialization in background
    initializeDatabaseInBackground().catch(error => {
      log(`Background database initialization error: ${error.message}`);
    });

    // Create server instance with routes
    const server = await registerRoutes(app);

    // Error handling middleware
    app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
      const status = err instanceof DatabaseConnectionError ? 503
        : err instanceof ConfigurationError ? 500
        : 500;
      const message = err.message || "Internal Server Error";
      log(`Error encountered: ${message}`);
      res.status(status).json({ message });
    });

    // Setup Vite or static files based on environment
    if (process.env.NODE_ENV === "development") {
      await setupVite(app, server);
      log('Vite setup completed in development mode');
    } else {
      // In production, serve from the dist/public directory
      const distPath = path.resolve(process.cwd(), "dist", "public");

      // Verify dist/public directory exists
      if (!fs.existsSync(distPath)) {
        log(`Build directory not found at ${distPath}`);
        log('Running build process...');
        await new Promise((resolve, reject) => {
          const { exec } = require('child_process');
          exec('npm run build', (error: Error | null) => {
            if (error) {
              log(`Build failed: ${error.message}`);
              reject(error);
            } else {
              log('Build completed successfully');
              resolve(true);
            }
          });
        });
      }

      // Double check the directory exists after potential build
      if (!fs.existsSync(distPath)) {
        throw new Error(`Build directory ${distPath} does not exist even after build attempt`);
      }

      // Serve static files
      app.use(express.static(distPath));

      // Serve index.html for all routes (SPA fallback)
      const indexPath = path.join(distPath, 'index.html');
      if (!fs.existsSync(indexPath)) {
        throw new Error(`index.html not found at ${indexPath}`);
      }

      app.get('*', (_req, res) => {
        res.sendFile(indexPath);
      });

      log('Static files setup completed in production mode');
    }

    // Start server
    const PORT = 5000;
    server.listen(PORT, "0.0.0.0", () => {
      log(`Server started successfully on port ${PORT}`);
    });

    // Handle cleanup
    process.on('SIGTERM', () => cleanup(server, 'SIGTERM'));
    process.on('SIGINT', () => cleanup(server, 'SIGINT'));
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