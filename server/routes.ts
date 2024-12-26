import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import session from "express-session";
import MemoryStore from "memorystore";
import { databaseService } from "./services/database";

// Middleware to handle database warmup period
const handleDatabaseWarmup = async (req: Request, res: Response, next: NextFunction) => {
  // Skip health check endpoint
  if (req.path === '/api/health') {
    return next();
  }

  const isHealthy = await databaseService.isHealthy();
  if (!isHealthy) {
    return res.status(503).json({
      error: 'Service temporarily unavailable',
      message: 'Database is initializing, please try again in a few moments',
      retryAfter: 5
    });
  }

  next();
};

export function registerRoutes(app: Express): Server {
  // Enhanced session store configuration
  const MemoryStoreConstructor = MemoryStore(session);
  const memoryStore = new MemoryStoreConstructor({
    checkPeriod: 86400000, // prune expired entries every 24h
    ttl: 86400000, // session TTL (24h)
  });

  // Session middleware setup
  app.use(session({
    store: memoryStore,
    secret: process.env.SESSION_SECRET || 'dev-secret-key',
    name: 'sessionId',
    cookie: {
      maxAge: 86400000,
      secure: process.env.NODE_ENV === 'production',
      httpOnly: true,
      sameSite: 'lax'
    },
    resave: false,
    saveUninitialized: false
  }));

  // Apply database warmup handling middleware
  app.use('/api', handleDatabaseWarmup);

  // Health check endpoint
  app.get('/api/health', async (_req, res) => {
    try {
      const isHealthy = await databaseService.isHealthy();
      const status = databaseService.getStatus();

      res.json({ 
        status: isHealthy ? 'healthy' : 'initializing',
        database: status,
        environment: process.env.NODE_ENV || 'development',
        timestamp: new Date().toISOString()
      });
    } catch (error: any) {
      res.status(503).json({
        status: 'error',
        error: error.message,
        timestamp: new Date().toISOString()
      });
    }
  });

  return createServer(app);
}