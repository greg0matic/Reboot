import type { Express } from "express";
import { createServer, type Server } from "http";
import session from "express-session";
import MemoryStore from "memorystore";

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

  // Simple health check endpoint
  app.get('/api/health', (_req, res) => {
    res.json({ 
      status: 'healthy',
      environment: process.env.NODE_ENV || 'development',
      timestamp: new Date().toISOString()
    });
  });

  return createServer(app);
}