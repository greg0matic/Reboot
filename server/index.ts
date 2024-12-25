import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";
import { db } from "@db";
import { users } from "@db/schema";
import { Server } from 'http';
import net from 'net';

// Validate environment and connections
async function validateEnvironment() {
  // Check critical environment variables
  const requiredEnvVars = ['DATABASE_URL'];
  const missingVars = requiredEnvVars.filter(varName => !process.env[varName]);

  if (missingVars.length > 0) {
    throw new Error(`Missing required environment variables: ${missingVars.join(', ')}`);
  }

  // Validate database connection
  try {
    // Execute a simple query to verify connection
    await db.select().from(users).limit(1);
    log('Database connection validated successfully');
  } catch (error: any) {
    throw new Error(`Database connection failed: ${error.message}`);
  }
}

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Logging middleware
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

// Enhanced cleanup function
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

    // Validate environment and connections first
    await validateEnvironment();
    log('Environment validation completed');

    // Create server instance
    const server = registerRoutes(app);

    // Error handling middleware
    app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
      const status = err.status || err.statusCode || 500;
      const message = err.message || "Internal Server Error";
      log(`Error encountered: ${message}`);
      res.status(status).json({ message });
    });

    // Setup Vite in development
    if (app.get("env") === "development") {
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