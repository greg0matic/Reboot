import express, { type Request, Response, NextFunction } from "express";
import { createServer } from "http";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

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

(async () => {
  const server = registerRoutes(app);

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    res.status(status).json({ message });
    throw err;
  });

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  // Port management configuration
  const PREFERRED_PORT = 5000;
  const MAX_PORT = 5050;
  
  // Function to find an available port
  const findAvailablePort = async (startPort: number, endPort: number): Promise<number> => {
    for (let port = startPort; port <= endPort; port++) {
      try {
        await new Promise((resolve, reject) => {
          const testServer = createServer();
          testServer.once('error', reject);
          testServer.once('listening', () => {
            testServer.close(resolve);
          });
          testServer.listen(port, '0.0.0.0');
        });
        return port;
      } catch (err) {
        if (port === endPort) {
          throw new Error(`No available ports found between ${startPort} and ${endPort}`);
        }
        continue;
      }
    }
    throw new Error(`No available ports found between ${startPort} and ${endPort}`);
  };

  // Enhanced cleanup with timeout
  const cleanup = (signal: string) => {
    log(`Received ${signal}, initiating graceful shutdown...`);
    
    // Set a timeout for forced shutdown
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

  // Register cleanup handlers
  process.on('SIGTERM', () => cleanup('SIGTERM'));
  process.on('SIGINT', () => cleanup('SIGINT'));
  
  // Handle uncaught errors
  process.on('uncaughtException', (error) => {
    log(`Uncaught Exception: ${error.message}`);
    cleanup('uncaughtException');
  });
  
  process.on('unhandledRejection', (reason) => {
    log(`Unhandled Rejection: ${reason}`);
    cleanup('unhandledRejection');
  });

  // Start server with dynamic port allocation
  try {
    const port = await findAvailablePort(PREFERRED_PORT, MAX_PORT);
    
    server.listen(port, "0.0.0.0", () => {
      log(`Server started successfully on port ${port}`);
      if (port !== PREFERRED_PORT) {
        log(`Note: Using alternate port ${port} because port ${PREFERRED_PORT} was unavailable`);
      }
      log(`Access the application at http://0.0.0.0:${port}`);
    });

    server.on('error', (error: any) => {
      log(`Server error: ${error.message}`);
      cleanup('server error');
    });
  } catch (error: any) {
    log(`Failed to start server: ${error.message}`);
    process.exit(1);
  }
})();
