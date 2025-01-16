import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";
import { createServer } from "http";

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

    if (app.get("env") === "development") {
      await setupVite(app, server);
    } else {
      serveStatic(app);
    }

    // Parse PORT from environment variable or use default
    const defaultPort = 5000;
    const envPort = process.env.PORT ? parseInt(process.env.PORT, 10) : defaultPort;
    const initialPort = Number.isNaN(envPort) ? defaultPort : envPort;

    // Check if a port is available
    const isPortAvailable = async (port: number): Promise<boolean> => {
      try {
        const testServer = createServer();

        const result = await new Promise<boolean>((resolve) => {
          testServer.once('error', () => {
            resolve(false);
          });

          testServer.once('listening', () => {
            testServer.close(() => resolve(true));
          });

          testServer.listen(port, '0.0.0.0');
        });

        return result;
      } catch {
        return false;
      }
    };

    const MAX_PORT_ATTEMPTS = 10;
    let activeServer: any = null;

    // Try to start server on available port
    const startServer = async (startPort: number): Promise<number> => {
      for (let port = startPort; port < startPort + MAX_PORT_ATTEMPTS; port++) {
        log(`Attempting to check availability of port ${port}...`);

        const available = await isPortAvailable(port);
        if (!available) {
          log(`Port ${port} is already in use, trying next port...`);
          continue;
        }

        log(`Port ${port} appears to be available, attempting to start server...`);

        try {
          if (activeServer) {
            await new Promise<void>((resolve) => {
              activeServer.close(() => resolve());
            });
          }

          const serverStarted = await new Promise<boolean>((resolve) => {
            const newServer = server.listen(port, '0.0.0.0', () => {
              activeServer = newServer;
              resolve(true);
            });

            newServer.once('error', (err: any) => {
              if (err.code === 'EADDRINUSE') {
                log(`Port ${port} was taken before we could start the server`);
                newServer.close();
                resolve(false);
              } else {
                throw err;
              }
            });

            newServer.keepAliveTimeout = 65000;
          });

          if (serverStarted) {
            log(`Successfully bound server to port ${port}`);
            return port;
          }

        } catch (err: any) {
          log(`Failed to start server on port ${port}: ${err.message}`);
          if (activeServer) {
            activeServer.close();
            activeServer = null;
          }
        }
      }

      throw new Error(`Could not find an available port after ${MAX_PORT_ATTEMPTS} attempts`);
    };

    // Graceful shutdown handler
    const cleanup = () => {
      if (activeServer) {
        activeServer.close(() => {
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

    const boundPort = await startServer(initialPort);
    log(`Application is running at http://0.0.0.0:${boundPort}`);

  } catch (error: any) {
    log(`Fatal error: ${error.message}`);
    process.exit(1);
  }
})();