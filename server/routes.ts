import type { Express } from "express";
import { createServer, type Server } from "http";

export function registerRoutes(app: Express): Server {
  // Health check endpoint with detailed status
  app.get('/api/health', (_req, res) => {
    try {
      res.json({ 
        status: 'healthy',
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      res.status(500).json({
        status: 'error',
        message: 'Health check failed',
        timestamp: new Date().toISOString()
      });
    }
  });

  // Initialize nutrition tracking endpoints
  app.get('/api/nutrition/status', (_req, res) => {
    try {
      res.json({
        status: 'ready',
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      res.status(500).json({
        status: 'error',
        message: 'Nutrition service status check failed',
        timestamp: new Date().toISOString()
      });
    }
  });

  // Global error handler
  app.use((err: any, _req: any, res: any, next: any) => {
    console.error('API Error:', err);

    // Don't expose internal error details in production
    const message = process.env.NODE_ENV === 'production' 
      ? 'Internal Server Error' 
      : err.message;

    res.status(err.status || 500).json({
      status: 'error',
      message,
      timestamp: new Date().toISOString()
    });

    next(err);
  });

  const httpServer = createServer(app);
  return httpServer;
}