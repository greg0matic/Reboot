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

(async () => {
  try {
    log('Starting server initialization...');

    if (!process.env.DATABASE_URL) {
      throw new ConfigurationError('Missing DATABASE_URL environment variable');
    }

    // Initialize database first
    try {
      log('Initializing database service...');
      await databaseService.initialize();
      log('Database initialization completed successfully');
    } catch (error: any) {
      log(`Database initialization failed: ${error.message}`);
      throw new DatabaseConnectionError(`Database initialization failed: ${error.message}`);
    }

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
      const distPath = path.resolve(process.cwd(), "dist", "public");

      if (!fs.existsSync(distPath)) {
        log('Production build directory not found, serving development build');
        await setupVite(app, server);
      } else {
        app.use(express.static(distPath));
        app.get('*', (_req, res) => {
          res.sendFile(path.join(distPath, 'index.html'));
        });
        log('Static files setup completed in production mode');
      }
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