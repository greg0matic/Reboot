import express, { type Express } from "express";
import { createServer, type Server } from "http";
import { unsplash } from './lib/unsplash';
import { contextMiddleware, updatePrompt } from "./middleware/contextMiddleware";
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

  // Chat endpoint with optimized context handling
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
        content: message
      });

      // Get OpenAI wrapper
      const openai = await getOpenAIWrapper();

      // Get chat completion with existing context (including system message)
      const result = await openai.chat({
        messages: req.session.chatContext.messages,
        sessionId: req.sessionID,
      });

      if (!result.success) {
        throw new Error('Failed to get chat completion');
      }

      // Add assistant response to context
      req.session.chatContext.messages.push({
        role: 'assistant',
        content: result.response
      });

      // Save the session
      await new Promise<void>((resolve, reject) => {
        req.session.save((err) => {
          if (err) reject(err);
          else resolve();
        });
      });

      return res.json({ response: result.response });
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

  // Update instructions endpoint
  app.post('/api/chat/instructions', contextMiddleware, async (req, res) => {
    try {
      const { instructions } = req.body;
      if (!instructions?.trim()) {
        return res.status(400).send('Instructions are required');
      }

      if (!req.session.chatContext) {
  req.session.chatContext = {
    messages: [],
    prompts: [],
    hasInitialPrompt: false
  };
}
      updatePrompt(req.session.chatContext, instructions);

      // Save the session
      await new Promise<void>((resolve, reject) => {
        req.session.save((err) => {
          if (err) reject(err);
          else resolve();
        });
      });

      return res.json({ success: true });
    } catch (error: any) {
      console.error('Update instructions error:', error);
      res.status(500).json({ 
        error: error.message || 'Internal server error',
        timestamp: new Date().toISOString()
      });
    }
  });

  // Reset chat endpoint
  app.post('/api/chat/reset', contextMiddleware, async (req, res) => {
    try {
      // Reset context to initial state
      if (!req.session.chatContext) {
        req.session.chatContext = {
          messages: [],
          prompts: [],
          hasInitialPrompt: false
        };
      }
      req.session.chatContext.messages = [];
      req.session.chatContext.prompts = [];
      req.session.chatContext.hasInitialPrompt = false;

      // Add system message
      const systemMessage = {
        role: 'system' as const,
        content: `You are AL, a proactive AI meal planning assistant. You take initiative in conversations by:

BEHAVIOR RULES:
1. Always start conversations with a warm greeting and helpful suggestions
2. Be proactive in gathering meal information
3. Always estimate nutritional values (calories, protein, carbs, fat)
4. Consider user health goals and dietary restrictions
5. Provide specific meal suggestions and alternatives
6. Keep responses clear and direct
7. Maintain a supportive and encouraging tone

For each meal discussion:
- Ask about portion sizes and ingredients
- Provide estimated nutritional breakdown
- Suggest healthy modifications when appropriate
- Consider sustainability and environmental impact
- Offer practical preparation tips`
      };

      req.session.chatContext.messages = [systemMessage];

      // Save the session
      await new Promise<void>((resolve, reject) => {
        req.session.save((err) => {
          if (err) reject(err);
          else resolve();
        });
      });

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