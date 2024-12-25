import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import session from "express-session";
import MemoryStore from "memorystore";
import { databaseService } from "./services/database";
import { sql } from "drizzle-orm";

// Middleware to handle database warmup period
const handleDatabaseWarmup = async (req: Request, res: Response, next: NextFunction) => {
  // Skip health check endpoint
  if (req.path === '/api/health') {
    return next();
  }

  const isHealthy = await databaseService.isHealthy();
  if (!isHealthy) {
    return res.status(503).json({
      error: 'Service temporarily degraded',
      message: 'Database is warming up, please try again in a few moments',
      retryAfter: 30
    });
  }

  next();
};

export async function registerRoutes(app: Express): Promise<Server> {
  // Enhanced session store configuration with proper error handling
  const MemoryStoreConstructor = MemoryStore(session);
  const memoryStore = new MemoryStoreConstructor({
    checkPeriod: 86400000, // prune expired entries every 24h
    ttl: 86400000, // session TTL (24h)
    stale: false,
  });

  // Session middleware setup with complete configuration
  app.use(session({
    store: memoryStore,
    secret: process.env.SESSION_SECRET || 'dev-secret-key-change-in-production',
    name: 'sessionId',
    cookie: {
      maxAge: 86400000, // 24 hours
      secure: process.env.NODE_ENV === 'production',
      httpOnly: true,
      sameSite: 'lax',
      path: '/'
    },
    resave: true,
    saveUninitialized: true,
    rolling: true
  }));

  // Apply database warmup handling middleware
  app.use('/api', handleDatabaseWarmup);

  // Enhanced health check endpoint with database validation
  app.get('/api/health', async (_req, res) => {
    try {
      const isHealthy = await databaseService.isHealthy();
      const status = databaseService.getStatus();

      res.json({ 
        status: isHealthy ? 'healthy' : 'warming_up',
        database: {
          ...status,
          timestamp: new Date().toISOString()
        },
        environment: process.env.NODE_ENV,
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

  // Create and return the server instance
  return createServer(app);
}