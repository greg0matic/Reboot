import express, { type Express } from "express";
import { createServer, type Server } from "http";
import pg from 'pg';
const { Pool } = pg;
import { unsplash } from './lib/unsplash';
import { contextMiddleware, updatePrompt, clearContext } from "./middleware/contextMiddleware";
import { getOpenAIWrapper, exportLogsAsText, clearLogs } from "./lib/openai";
import { mealsService } from './services/database';

export function registerRoutes(app: Express): Server {
  app.use(express.json());

  app.post('/api/import', async (req, res) => {
    try {
      const meals = Array.isArray(req.body) ? req.body : [req.body];
      for (const meal of meals) {
        await mealsService.createMeal(
          meal.name,
          meal.meal_type,
          new Date(meal.date),
          meal.type,
          JSON.stringify(meal.components)
        );
      }
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
  // Health check endpoint with PostgreSQL status
  app.get('/api/health', async (_req, res) => {
    try {
      console.log('DATABASE_URL:', process.env.DATABASE_URL);
      const pool = new Pool({
        connectionString: process.env.DATABASE_URL
      });

      const client = await pool.connect();
      await client.query('SELECT NOW()');
      client.release();

      res.json({ 
        status: 'healthy',
        database: 'connected',
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error('Database health check failed:', error);
      res.status(500).json({
        status: 'error',
        database: 'disconnected',
        message: 'Database connection failed',
        timestamp: new Date().toISOString()
      });
    }
  });

  // Chat endpoint with structured JSON response handling
  app.post('/api/chat', contextMiddleware, async (req, res) => {
    try {
      const { message } = req.body;
      if (!message?.trim()) {
        return res.status(400).send('Message is required');
      }

      // Ensure chat context exists
      if (!req.session.chatContext) {
        throw new Error('Chat context not initialized');
      }

      // Add user message to context
      req.session.chatContext.messages.push({
        role: 'user',
        content: message || ''
      });

      // Get OpenAI wrapper
      const openai = await getOpenAIWrapper();

      // Always send system instructions first
      const messagesToSend = [
        {
          role: 'developer',
          content: req.session.chatContext.prompts[0] || ''
        },
        ...req.session.chatContext.messages
      ];

      const result = await openai.chat({
        messages: messagesToSend,
        sessionId: req.sessionID,
      });

      if (!result.success || !result.response) {
        throw new Error('Failed to get chat completion');
      }

      // Add assistant response to context
      console.log('OpenAI Response:', JSON.stringify(result.response, null, 2));
      req.session.chatContext.messages.push({
        role: 'assistant',
        content: result.response.conversation_response.text
      });

      // Save session in background
      req.session.save((err) => {
        if (err) console.error('Session save error:', err);
      });

      // Return response immediately
      return res.json(result.response);
    } catch (error: any) {
      const errorMessage = error instanceof Error ? error.message : 'Internal server error';
      console.error('Detailed chat error:', {
        message: errorMessage,
        stack: error instanceof Error ? error.stack : undefined,
        timestamp: new Date().toISOString()
      });
      res.status(500).json({ 
        error: errorMessage,
        timestamp: new Date().toISOString()
      });
    }
  });

  // Update instructions endpoint with proper cache control
  app.post('/api/chat/instructions', contextMiddleware, async (req, res) => {
    try {
      const { instructions } = req.body;
      console.log('Received instructions:', instructions?.slice(0, 100) + '...');
      
      if (!instructions?.trim()) {
        console.error('Instructions missing or empty');
        return res.status(400).json({ error: 'Instructions are required' });
      }

      // Ensure session exists
      if (!req.session) {
        console.error('Session not initialized');
        throw new Error('Session not initialized');
      }

      // Clear existing context and reinitialize
      if (!req.session.chatContext) {
        req.session.chatContext = {
          messages: [],
          prompts: [],
          hasInitialPrompt: false
        };
      }

      // Clear existing context
      clearContext(req.session.chatContext);

      // Update with new instructions
      updatePrompt(req.session.chatContext, instructions, req);
      console.log('Instructions updated successfully');

      // Set cache control headers
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
      res.setHeader('Expires', '0');
      res.setHeader('Pragma', 'no-cache');

      // Save the session
      await new Promise<void>((resolve, reject) => {
        req.session.save((err) => {
          if (err) {
            console.error('Session save error:', err);
            reject(err);
          } else {
            resolve();
          }
        });
      });

      console.log('Session saved successfully');
      return res.json({ success: true, message: 'Instructions updated successfully' });
    } catch (error: any) {
      console.error('Update instructions error:', error);
      res.status(500).json({ 
        error: error.message || 'Internal server error',
        timestamp: new Date().toISOString()
      });
    }
  });

  // Reset chat endpoint with cache control
  app.post('/api/chat/reset', contextMiddleware, async (req, res) => {
    try {
      if (!req.session.chatContext) {
        req.session.chatContext = {
          messages: [],
          prompts: [],
          hasInitialPrompt: false
        };
      }

      clearContext(req.session.chatContext);

      // Save the session
      await new Promise<void>((resolve, reject) => {
        req.session.save((err) => {
          if (err) reject(err);
          else resolve();
        });
      });

      // Set cache control headers
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
      res.setHeader('Expires', '0');
      res.setHeader('Pragma', 'no-cache');

      return res.json({ success: true });
    } catch (error: any) {
      console.error('Reset chat error:', error);
      res.status(500).json({ 
        error: error.message || 'Internal server error',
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

  // Add new endpoint to export OpenAI API logs
  app.get('/api/logs/export', (_req, res) => {
    try {
      const logs = exportLogsAsText();
      if (!logs || logs.trim().length === 0) {
        return res.status(404).json({
          error: 'No logs available',
          timestamp: new Date().toISOString()
        });
      }
      res.setHeader('Content-Type', 'text/plain');
      res.setHeader('Content-Disposition', 'attachment; filename=openai-logs.txt');
      res.send(logs);
    } catch (error: any) {
      console.error('Export logs error:', error);
      res.status(500).json({ 
        error: error.message || 'Failed to export logs',
        timestamp: new Date().toISOString()
      });
    }
  });

  app.post('/api/logs/clear', (_req, res) => {
    try {
      clearLogs();
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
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

  // Meals endpoints
  app.post('/api/meals', async (req, res) => {
    try {
      const { name, meal_type, date, type, components } = req.body;
      const id = await mealsService.createMeal(name, meal_type, new Date(date), type, components);
      res.json({ id, name, meal_type, date, type });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get('/api/meals', async (req, res) => {
    try {
      const meals = await mealsService.getMeals();
      res.json(meals);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get('/api/meal-image/:query', async (req, res) => {
    try {
      const result = await unsplash.search.getPhotos({
        query: req.params.query + ' food meal',
        perPage: 1,
      });
      res.json({ url: result.response?.results[0]?.urls.regular || '' });
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch image' });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}