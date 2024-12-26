import type { Express } from "express";
import { createServer, type Server } from "http";

export function registerRoutes(app: Express): Server {
  // Health check endpoint with detailed status
  app.get('/api/health', (_req, res) => {
    res.json({ 
      status: 'healthy',
      environment: process.env.NODE_ENV || 'development',
      timestamp: new Date().toISOString(),
      services: {
        api: true,
        database: true
      }
    });
  });

  // Initialize nutrition tracking endpoints
  app.get('/api/nutrition/status', (_req, res) => {
    res.json({
      ready: true,
      features: ['chat', 'tracking', 'visualization'],
      version: '1.0.0',
      services: {
        chat: true,
        tracking: true,
        visualization: true
      }
    });
  });

  // Error handling middleware
  app.use((err: any, _req: any, res: any, next: any) => {
    console.error('API Error:', err);
    res.status(err.status || 500).json({
      error: err.message || 'Internal Server Error',
      timestamp: new Date().toISOString()
    });
    next(err);
  });

  const httpServer = createServer(app);
  return httpServer;
}