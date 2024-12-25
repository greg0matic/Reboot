import type { Express } from "express";
import { createServer, type Server } from "http";
import session from "express-session";
import MemoryStore from "memorystore";
import { db, validateConnection } from "@db";
import { sql } from "drizzle-orm";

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

  // Enhanced health check endpoint with database validation
  app.get('/api/health', async (req, res) => {
    try {
      // Verify database connection
      const dbConnected = await validateConnection(1); // Quick check with single attempt
      const dbResponse = dbConnected ? await db.execute(sql`SELECT NOW()`) : null;

      res.json({ 
        status: dbConnected ? 'ok' : 'degraded',
        database: {
          connected: dbConnected,
          timestamp: dbResponse ? new Date().toISOString() : null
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