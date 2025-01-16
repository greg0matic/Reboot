import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";
import session from "express-session";
import createMemoryStore from "memorystore";

const app = express();

// Basic middleware
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Setup session middleware
const MemoryStore = createMemoryStore(session);
const sessionMiddleware = session({
  secret: process.env.REPL_ID || "meal-planner-secret",
  resave: false,
  saveUninitialized: false,
  store: new MemoryStore({
    checkPeriod: 86400000 // prune expired entries every 24h
  }),
  cookie: {
    secure: process.env.NODE_ENV === "production",
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
});

app.use(sessionMiddleware);

// Simple request logging
app.use((req, res, next) => {
  const start = Date.now();
  res.on("finish", () => {
    const duration = Date.now() - start;
    log(`${req.method} ${req.path} ${res.statusCode} in ${duration}ms`);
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

    // ALWAYS serve the app on port 5000
    // this serves both the API and the client
    const PORT = process.env.PORT || 5001; // Change default port to 5001
    const MAX_PORT_ATTEMPTS = 10;
    
    const startServer = async (initialPort: number) => {
      // Try to release the port if it's in use
      const net = await import('net');
      const testServer = net.createServer()
        .once('error', async (err: any) => {
          if (err.code === 'EADDRINUSE') {
            console.log(`Port ${initialPort} in use, trying alternative ports...`);
          }
        })
        .once('listening', () => {
          testServer.close();
        });

      await new Promise(resolve => testServer.listen(initialPort, '0.0.0.0', resolve));

      for (let port = initialPort; port < initialPort + MAX_PORT_ATTEMPTS; port++) {
        try {
          await new Promise((resolve, reject) => {
            const instance = server.listen(port, "0.0.0.0", () => {
              log(`serving on port ${port}`);
              resolve(instance);
            });
            
            instance.on('error', (err: any) => {
              if (err.code === 'EADDRINUSE') {
                log(`Port ${port} is in use, trying next port`);
                instance.close();
                resolve(null);
              } else {
                reject(err);
              }
            });
            
            instance.keepAliveTimeout = 65000;
          });
          
          // If we get here, the server started successfully
          break;
        } catch (err) {
          console.error('Server error:', err);
          if (port === initialPort + MAX_PORT_ATTEMPTS - 1) {
            throw err; // Give up after MAX_PORT_ATTEMPTS
          }
        }
      }
    };

    let serverInstance: Server | null = null;

    const cleanup = () => {
      console.log('Cleaning up...');
      if (serverInstance) {
        serverInstance.close(() => {
          console.log('Server closed');
          process.exit(0);
        });
      } else {
        process.exit(0);
      }
    };

    process.on('SIGINT', cleanup);
    process.on('SIGTERM', cleanup);
    process.on('uncaughtException', (err) => {
      console.error('Uncaught exception:', err);
      cleanup();
    });

    serverInstance = await startServer(PORT);
  } catch (error: any) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
})();