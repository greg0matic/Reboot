
import express from 'express';
import { Request, Response } from 'express';

export function registerRoutes(app: express.Express) {
  // Define your API routes here
  app.get('/api/test', (req: Request, res: Response) => {
    res.json({ message: 'API working!' });
  });
  
  // Add other routes as needed
  app.get('/api/health', (req: Request, res: Response) => {
    res.json({ status: 'healthy' });
  });
}
