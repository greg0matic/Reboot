import type { Express } from "express";
import { createServer, type Server } from "http";

export function registerRoutes(app: Express): Server {
  app.post('/api/chat', async (req, res) => {
    const { prompt, message } = req.body;
    
    try {
      // Simulate ChatGPT response for now
      // In production, integrate with actual OpenAI API
      const response = {
        response: `Simulated response to: ${message}\nUsing prompt: ${prompt}`
      };
      
      res.json(response);
    } catch (error) {
      res.status(500).json({ error: 'Failed to get response' });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
