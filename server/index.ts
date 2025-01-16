import express, { type Request, Response, NextFunction } from "express";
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
  try {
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

    // Parse PORT from environment variable or use default
    const defaultPort = 5000;
    const envPort = process.env.PORT ? parseInt(process.env.PORT, 10) : defaultPort;
    const initialPort = Number.isNaN(envPort) ? defaultPort : envPort;

    const MAX_PORT_ATTEMPTS = 10;
    let currentServer: any = null;
    let finalPort: number | null = null;

    const startServer = async (initialPort: number): Promise<void> => {
      for (let port = initialPort; port < initialPort + MAX_PORT_ATTEMPTS; port++) {
        try {
          // Clean up previous server instance if it exists
          if (currentServer) {
            await new Promise<void>((resolve) => {
              currentServer.close(() => resolve());
            });
          }

          // Create a new promise that will resolve when the server starts
          // or reject if there's an error
          await new Promise<void>((resolve, reject) => {
            const newServer = server.listen(port, "0.0.0.0", () => {
              finalPort = port;
              currentServer = newServer;
              resolve();
            });

            newServer.on('error', (err: any) => {
              if (err.code === 'EADDRINUSE') {
                log(`Port ${port} is in use, trying next port...`);
                newServer.close();
                resolve(); // Resolve to try next port
              } else {
                reject(err); // Reject for other errors
              }
            });

            // Set keep-alive timeout
            newServer.keepAliveTimeout = 65000;
          });

          // If we successfully bound to a port, break out of the loop
          if (finalPort !== null) {
            log(`Server successfully started on port ${finalPort}`);
            return;
          }
        } catch (err: any) {
          if (port === initialPort + MAX_PORT_ATTEMPTS - 1) {
            log(`Failed to find an available port after ${MAX_PORT_ATTEMPTS} attempts`);
            throw err;
          }
          // Log the error but continue trying
          log(`Failed to start on port ${port}: ${err.message}`);
        }
      }

      // If we get here without finding a port, throw an error
      throw new Error(`Could not find an available port after ${MAX_PORT_ATTEMPTS} attempts`);
    };

    const cleanup = () => {
      if (currentServer) {
        currentServer.close(() => {
          log('Server closed gracefully');
          process.exit(0);
        });
      } else {
        process.exit(0);
      }
    };

    // Setup cleanup handlers
    process.on('SIGINT', cleanup);
    process.on('SIGTERM', cleanup);
    process.on('uncaughtException', (err) => {
      log(`Uncaught exception: ${err.message}`);
      cleanup();
    });

    await startServer(initialPort);
  } catch (error: any) {
    log(`Fatal error: ${error.message}`);
    process.exit(1);
  }
})();