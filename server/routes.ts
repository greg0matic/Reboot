import express, { type Express } from "express";
import { createServer, type Server } from "http";
import path from 'path';
import { fileURLToPath } from 'url';
import pg from 'pg';
const { Pool } = pg;
import { unsplash } from './lib/unsplash';
import { contextMiddleware, updatePrompt, clearContext } from "./middleware/contextMiddleware";
import {chatMeal} from "./lib/openai";
import { mealsService } from './services/database';
import {ChatCompletionMessageParam} from "openai/src/resources/chat/completions";
import {
  ChatPostRequestSchema,
  NewChatRequest,
  NewChatRequestSchema,
  NewChatResponse,
  ChatPostRequest,
  MealComponentSchema
} from "../shared/schema";
import {initialMealMessage} from "./lib/prompt";
import {db} from "../db";
import {chatTable, messageTable} from "../db/schema"
import {text, timestamp, uuid} from "drizzle-orm/pg-core/index";
import {eq, desc} from "drizzle-orm";
import { zodToJsonSchema } from "zod-to-json-schema";
import assert from "node:assert/strict";

// ES Module dirname equivalent
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function registerRoutes(app: Express): Server {
  app.use(express.json());

  // Set up EJS as the view engine
  app.set('view engine', 'ejs');
  app.set('views', path.join(__dirname, 'views'));

  // New route for listing all chats
  app.get('/chats', async (req, res) => {
    try {
      const chats = await db.query.chatTable.findMany({
        orderBy: [desc(chatTable.createdAt)],
        with: {
          messages: {
            orderBy: [messageTable.messageIndex],
            where: eq(messageTable.role, 'user'),  // Only get user messages
            limit: 2,
          }
        }
      });

      const processedChats = chats.map(chat => ({
        ...chat,
        firstMessage: chat.messages[chat.messages.length - 1]  // 2nd message should be last
      }));

      res.render('chats', { chats: processedChats });
    } catch (error: any) {
      console.error('Error fetching chats:', error);
      res.status(500).send('Error fetching chats');
    }
  });

  // New route for showing individual chat
  app.get('/chats/:id', async (req, res) => {
    try {
      const chatId = req.params.id;
      const messages = await db.query.messageTable.findMany({
        where: eq(messageTable.chatId, chatId),
        orderBy: [messageTable.messageIndex]
      });

      if (!messages.length) {
        return res.status(404).send('Chat not found');
      }

      res.render('chat', { messages });
    } catch (error: any) {
      console.error('Error fetching chat:', error);
      res.status(500).send('Error fetching chat');
    }
  });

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

  app.post('/api/chat/new', contextMiddleware, async (req, res) => {
    let body: NewChatRequest;
    try {
      body = NewChatRequestSchema.parse(req.body);
    } catch (error) {
      res.status(400);
      return;
    }

    const initialMessage: ChatCompletionMessageParam = {
      role: 'user',
      content: initialMealMessage(body.mealType)
    };
    const chatResponse = await chatMeal({messages: [initialMessage]});

    const chatRow = await db.insert(chatTable).values({}).returning();
    const chatId=  chatRow[0].id;

    await db.insert(messageTable).values([{...initialMessage,
      chatId: chatId,
      messageIndex: 0,
    }, {
      content: JSON.stringify(chatResponse),
      role: 'assistant',
      chatId: chatId,
      messageIndex: 1,
    }]);

    res.json({
      chatId: chatId,
      meal: chatResponse
    });
  });

  app.post('/api/chat/post', contextMiddleware, async (req, res) => {
    let body: ChatPostRequest;
    try {
      body = ChatPostRequestSchema.parse(req.body);
    } catch (error) {
      res.status(400);
      return;
    }
    const chatId = body.chatId;

    // Load all messages in the chat.
    let messageRows = await db.query.messageTable.findMany({
      where: eq(messageTable.chatId, chatId),
      orderBy: [messageTable.messageIndex]
    });
    // This works because there are always some saved messages and the list is already sorted.
    const maxMessageIndex = messageRows[messageRows.length - 1].messageIndex;

    // For now, drop the 1st user message and the reply.
    // This means the chat starts with the users 1st response. (e.g. the first bubble they click)
    assert(messageRows[0].content.startsWith("You could help me plan"));
    messageRows.splice(0, 2);  // remove 1st two items

    const newMessage = {
      role: 'user',
      content: body.message
    };
    const messages = [...messageRows.map(row => {
      return {
        role: row.role,
        content: row.content,
      };
    }), newMessage];
    const chatResponse = await chatMeal({messages: messages});

    await db.insert(messageTable).values([{...newMessage,
      chatId: chatId,
      messageIndex: maxMessageIndex + 1n,
    }, {
      content: JSON.stringify(chatResponse),
      role: 'assistant',
      chatId: chatId,
      messageIndex: maxMessageIndex + 2n,
    }]);

    res.json({
      chatId: chatId,
      meal: chatResponse
    });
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

  app.get('/api/zod', async (req, res) => {
    res.json(zodToJsonSchema(MealComponentSchema));
  });

  const httpServer = createServer(app);
  return httpServer;
}