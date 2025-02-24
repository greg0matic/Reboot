import express, { type Express } from "express";
import { createServer, type Server } from "http";
import path from 'path';
import { fileURLToPath } from 'url';
import pg from 'pg';
const { Pool } = pg;
import { unsplash } from './lib/unsplash';
import {chatMeal} from "./lib/openai";
import { mealsService } from './services/database';
import {ChatCompletionMessageParam} from "openai/src/resources/chat/completions";
import {
  ChatPostRequestSchema,
  NewChatRequest,
  NewChatRequestSchema,
  NewChatResponse,
  ChatPostRequest,
  MealComponentSchema, ChatConsumeRequest, ChatConsumeRequestSchema,
  MealMetricsNumerical, NutritionWeekResponse, MealType, MealComponent
} from "../shared/schema";
import {initialMealMessage} from "./lib/prompt";
import {db} from "../db";
import {chatTable, consumedTable, messageTable} from "../db/schema"
import {eq, desc, and, gte, lte} from "drizzle-orm";
import { zodToJsonSchema } from "zod-to-json-schema";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";

// ES Module dirname equivalent
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const JWT_SECRET = 'z/0C2EmqTwiDhqbn+6+IEXVoyh/+AMO4MZuQfqQ0NfEWbMpbwK9q7L4a3XbnsxsmUrxONcqsvKl18U+T1WpD+Q==';

function authenticateJWT(req, res, next) {
  const authHeader = req.headers["authorization"];

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Unauthorized: No token provided" });
  }

  const token = authHeader.split(" ")[1]; // Extract token

  const tok = jwt.decode(token);  // fixme: verify
  if (!tok) {
    return res.status(401).json({ message: "Unauthorized: decode failed" });
  }
  req.user = tok; // Store decoded token in request
  next();
}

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

  app.post('/api/chat/new', authenticateJWT, async (req, res) => {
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

    const chatRow = await db.insert(chatTable).values({
      userId: req.user.sub,
    }).returning();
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

  app.post('/api/chat/post', authenticateJWT, async (req, res) => {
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

  app.post('/api/chat/consume', authenticateJWT, async (req, res) => {
    let body: ChatConsumeRequest;
    try {
      body = ChatConsumeRequestSchema.parse(req.body);
    } catch (error) {
      res.status(400);
      return;
    }
    const chatId = body.chatId;

    // Sum totals. To allow updating components we will query in descending order and only sum if the component name
    // has not been seen before.
    const sum = {
      calories: 0,
      fat_g: 0,
      protein_g: 0,
      carbs_g: 0,
    };
    const result = await db.select()
        .from(messageTable)
        .where(eq(messageTable.chatId, chatId))
        .orderBy(desc(messageTable.messageIndex));
    const seen = new Set<string>();

    result.forEach(row => {
      var mealComponent: MealComponent;
      try {
        mealComponent = MealComponentSchema.parse(JSON.parse(row.content));
      } catch {
        return;
      }
      const componentName = mealComponent.user_response.component_metrics.name;
      if (seen.has(componentName)) {
        return;
      }
      seen.add(componentName);
      const metrics = mealComponent.user_response.component_metrics.nutritional_metrics;
      for (const prop in metrics) {
        sum[prop] += metrics[prop];
      }
    });

    await db.insert(consumedTable).values({
      chatId,
      userId: req.user.sub,
      createdAt: body.date,

      mealType: body.mealType,
      mealName: "",

      ...sum
    });

    res.json({
      chatId: chatId,
    });
  });

  // Reporting
  app.get('/api/nutrition/week', authenticateJWT, async (req, res) => {
    try {
      const startTime = new Date(req.query.startTime as string);
      const endTime = new Date(req.query.endTime as string);

      // Validate dates
      if (isNaN(startTime.getTime()) || isNaN(endTime.getTime())) {
        return res.status(400).json({ error: 'Invalid date format' });
      }

      const result = await db.select()
        .from(consumedTable)
        .where(and(
            eq(consumedTable.userId, req.user.sub),
            gte(consumedTable.createdAt, startTime),
            lte(consumedTable.createdAt, endTime)
        ));

    const dailyMetricsByType: Record<string, MealMetricsNumerical[]> = {};
    const dailyTotals: MealMetricsNumerical[] = Array(7).fill(null).map(() => ({
      calories: 0,
      fat_g: 0,
      protein_g: 0,
      carbs_g: 0,
    }));

    result.forEach(row => {
      const dayIndex = Math.floor((row.createdAt.getTime() - startTime.getTime()) / (1000 * 60 * 60 * 24));
      if (dayIndex >= 0 && dayIndex < 7) {
        const metrics = {
          calories: row.calories,
          fat_g: row.fat_g,
          protein_g: row.protein_g,
          carbs_g: row.carbs_g,
        };
        const mealType = row.mealType;

        // Initialize arrays for meal type if not exists
        if (!dailyMetricsByType[mealType]) {
          dailyMetricsByType[mealType] = Array(7).fill(null).map(() => ({
            calories: 0,
            fat_g: 0,
            protein_g: 0,
            carbs_g: 0,
          }));
        }

        // Add to meal type totals
        for (const prop in metrics) {
          dailyMetricsByType[mealType][dayIndex][prop] += metrics[prop];
          dailyTotals[dayIndex][prop] += metrics[prop];
        }
      }
    });

    const sum = dailyTotals.reduce((acc, day) => ({
      calories: acc.calories + day.calories,
      fat_g: acc.fat_g + day.fat_g,
      protein_g: acc.protein_g + day.protein_g,
      carbs_g: acc.carbs_g + day.carbs_g
    }), {
      calories: 0,
      fat_g: 0,
      protein_g: 0,
      carbs_g: 0
    });

    const dailyCalories = dailyTotals.map(day => day.calories);

    // Calculate today's totals
    const today = new Date();
    today.setHours(0,0,0,0);
    const todayMetrics = result.filter(row => {
      const rowDate = new Date(row.createdAt);
      rowDate.setHours(0,0,0,0);
      return rowDate.getTime() === today.getTime();
    }).reduce((acc, row) => {
      if (!acc[row.mealType]) {
        acc[row.mealType] = 0;
      }
      acc[row.mealType] += row.calories;
      return acc;
    }, {} as Record<string, number>);

    const response: NutritionWeekResponse = {
      startTime: startTime.toISOString(), 
      endTime: endTime.toISOString(),
      sum: sum,
      dailyCalories,
      dailyMetricsByType,
      dailyTotals,
      todayMetrics
    };
    res.json(response);
    } catch (error) {
      console.error('Error in week API:', error);
      res.status(500).json({ error: 'Internal server error' });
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
      const start = req.query.start ? new Date(req.query.start as string) : undefined;
      const end = req.query.end ? new Date(req.query.end as string) : undefined;
      const meals = await mealsService.getMeals(start, end);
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