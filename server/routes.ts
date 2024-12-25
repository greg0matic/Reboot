import type { Express } from "express";
import { createServer, type Server } from "http";
import session from "express-session";
import MemoryStore from "memorystore";

export function registerRoutes(app: Express): Server {
  const MemoryStoreConstructor = MemoryStore(session);
  const memoryStore = new MemoryStoreConstructor({
    checkPeriod: 86400000, // prune expired entries every 24h
    ttl: 86400000, // session TTL (24h)
    stale: false,
  });

  // Session middleware setup with complete cookie configuration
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

  // Test endpoint
  app.get('/api/health', (_req, res) => {
    res.json({ 
      status: 'ok', 
      environment: process.env.NODE_ENV,
      timestamp: new Date().toISOString() 
    });
  });

  // Create and return the server instance
  return createServer(app);
}