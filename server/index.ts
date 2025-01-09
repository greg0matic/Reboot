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
    // Only seed and migrate when NODE_ENV is development and SKIP_SEED is not set
    if (process.env.NODE_ENV !== 'production' && !process.env.SKIP_SEED) {
      console.log('Running migrations and seeding database...');
      
      // Run migrations first
      const { drizzle } = await import('drizzle-kit');
      await drizzle('push:pg');
      console.log('Migrations completed');

      // Import required modules
      const { db } = await import('../db/index.js');
      const { meals } = await import('../db/schema.js');
      const { mealFixtures } = await import('../db/fixtures.js');

      try {
        // Truncate tables
        await db.delete(meals);

        // Insert fixtures
        for (const fixture of mealFixtures) {
          await db.insert(meals).values(fixture);
        }

        console.log('Database seeded successfully');
      } catch (error) {
        console.error('Seeding failed:', error);
      }
    }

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
    const PORT = process.env.PORT || 5000;
    const startServer = (port: number) => {
      server.listen(port, "0.0.0.0", () => {
        log(`serving on port ${port}`);
      }).on('error', (err: any) => {
        if (err.code === 'EADDRINUSE') {
          console.error(`Port ${port} is already in use. Trying port ${port + 1}`);
          startServer(port + 1);
        } else {
          console.error('Server error:', err);
        }
      }).keepAliveTimeout = 65000;
    };

    startServer(PORT);
  } catch (error: any) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
})();