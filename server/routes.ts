import type { Express } from "express";
import { createServer, type Server } from "http";
import session from "express-session";
import MemoryStore from "memorystore";
import { getOpenAIWrapper, testConnection, resetInstance } from './lib/openai';
import { updatePrompt } from './middleware/contextMiddleware';

// Type definitions
interface PromptTemplate {
  id: string;
  name: string;
  description: string;
  content: string;
}

interface MealMetrics {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface ChatContext {
  messages: ChatMessage[];
  prompts: string[];
  hasInitialPrompt: boolean;
}

// Add type declarations for global customTemplates
declare global {
  var customTemplates: PromptTemplate[];
}

// Initialize custom templates if not exists
if (typeof global.customTemplates === 'undefined') {
  global.customTemplates = [];
}

const DEFAULT_MAX_TOKENS = 500;

function extractMealMetrics(content: string): MealMetrics | null {
  try {
    // Look for JSON structure in the content
    const jsonMatch = content.match(/\{[\s\S]*?"calories"[\s\S]*?\}/);
    if (!jsonMatch) return null;

    const jsonStr = jsonMatch[0];
    const metrics = JSON.parse(jsonStr);

    // Validate the metrics object has required fields
    if (typeof metrics.calories === 'number' &&
        typeof metrics.protein === 'number' &&
        typeof metrics.carbs === 'number' &&
        typeof metrics.fat === 'number') {
      return {
        calories: metrics.calories,
        protein: metrics.protein,
        carbs: metrics.carbs,
        fat: metrics.fat
      };
    }
    return null;
  } catch (error) {
    console.warn('Failed to extract meal metrics:', error);
    return null;
  }
}

function createSystemPrompt(instructions?: string): string {
  if (!instructions?.trim()) {
    return '';
  }
  return instructions.trim();
}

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
    secret: process.env.SESSION_SECRET || 'your-secret-key',
    name: 'sessionId',
    cookie: {
      maxAge: 86400000, // 24 hours
      secure: false,
      httpOnly: true,
      sameSite: 'lax',
      path: '/'
    },
    resave: true,
    saveUninitialized: true,
    rolling: true
  }));

  // Test endpoint for OpenAI connection
  app.get('/api/test-openai', async (_req, res) => {
    try {
      console.log('Testing OpenAI connection...');
      const result = await testConnection();

      if (!result.success) {
        console.error('OpenAI connection test failed:', result.error);
        return res.status(503).json({
          success: false,
          error: 'OpenAI service unavailable',
          details: result.error,
          retryAfter: 5000
        });
      }

      console.log('OpenAI connection test successful');
      return res.json(result);
    } catch (error: any) {
      console.error('Test endpoint error:', {
        message: error.message,
        name: error.name,
        status: error.status,
        code: error.code,
        type: error.type,
        timestamp: new Date().toISOString()
      });

      return res.status(500).json({
        success: false,
        error: 'Unexpected error during connection test',
        details: error.message,
        retryAfter: 3000
      });
    }
  });

  // Enhanced chat endpoint with meal metrics support
  app.post('/api/chat', async (req, res) => {
    const { prompt, message } = req.body;

    console.log('Received chat request:', {
      hasPrompt: !!prompt,
      messageLength: message?.length,
      promptLength: prompt?.length
    });

    try {
      // Ensure chat context exists
      if (!req.session.chatContext) {
        throw new Error('Chat context not initialized');
      }

      const chatContext = req.session.chatContext;

      // Handle prompt/instruction updates
      if (prompt && typeof prompt === 'string') {
        console.log('Processing new prompt:', {
          hasExistingPrompts: chatContext.prompts.length > 0,
          isNewPrompt: !chatContext.prompts.includes(prompt),
          promptType: typeof prompt,
          promptLength: prompt.length
        });

        // For new prompts, update context and generate initial response
        if (!chatContext.prompts.includes(prompt)) {
          try {
            console.log('Applying new instructions and generating initial response');
            updatePrompt(chatContext, prompt);
            const wrapper = await getOpenAIWrapper();

            const initialPrompt = `You are starting a new conversation. Your name is AL. Begin with a warm, natural greeting and ask what the user would like to discuss about their meal. Remember to:

1. Always include nutrition metrics in this exact JSON format when discussing meals:
{
  "calories": number,
  "protein": number,
  "carbs": number,
  "fat": number
}

2. When offering choices, use this format for interaction buttons:
{"text": "Option text", "value": "option_value", "style": "default"}`;

            chatContext.messages.push({
              role: 'user',
              content: initialPrompt
            });

            const result = await wrapper.chat({
              messages: chatContext.messages,
              maxTokens: DEFAULT_MAX_TOKENS
            });

            if (!result?.success || !result?.response) {
              throw new Error('Failed to get valid response from OpenAI');
            }

            // Remove the temporary prompt message
            chatContext.messages.pop();

            // Add assistant's response to context
            chatContext.messages.push({
              role: 'assistant',
              content: result.response
            });

            // Extract meal metrics if present
            const metrics = extractMealMetrics(result.response);

            // Save updated context
            await new Promise<void>((resolve, reject) => {
              req.session.save((err) => {
                if (err) {
                  console.error('Failed to save context after initial response:', err);
                  reject(err);
                } else {
                  console.log('Context saved successfully');
                  resolve();
                }
              });
            });

            return res.json({
              response: result.response,
              metrics,
              model: result.details.model,
              contextSize: chatContext.messages.length,
              isInitialResponse: true
            });

          } catch (error) {
            console.error('Error processing new instructions:', error);
            throw error;
          }
        }
      }

      // Handle regular message flow
      if (!message?.trim()) {
        return res.status(400).json({ error: 'Message is required' });
      }

      // Get OpenAI wrapper
      const wrapper = await getOpenAIWrapper();

      // Add user message to context
      chatContext.messages.push({
        role: 'user',
        content: message
      });

      // Always remind AI about nutrition metrics format
      const conversationPrompt = `Remember to:
1. Keep conversation natural and engaging
2. Always include nutrition metrics in JSON format when discussing meals:
{
  "calories": number,
  "protein": number,
  "carbs": number,
  "fat": number
}

3. When offering choices, use this format:
{"text": "Option text", "value": "option_value", "style": "default"}

User's message: ${message}`;

      chatContext.messages.push({
        role: 'system',
        content: conversationPrompt
      });

      // Make chat completion request
      const result = await wrapper.chat({
        messages: chatContext.messages,
        maxTokens: DEFAULT_MAX_TOKENS
      });

      if (!result?.success || !result?.response) {
        throw new Error('Failed to get valid response from OpenAI');
      }

      // Remove the temporary system prompt
      chatContext.messages.pop();

      // Extract meal metrics if present
      const metrics = extractMealMetrics(result.response);

      // Add assistant's response to context
      chatContext.messages.push({
        role: 'assistant',
        content: result.response
      });

      // Save updated context
      await new Promise<void>((resolve, reject) => {
        req.session.save((err) => {
          if (err) {
            console.error('Failed to save context after response:', err);
            reject(err);
          } else {
            console.log('Context saved successfully');
            resolve();
          }
        });
      });

      return res.json({
        response: result.response,
        metrics,
        model: result.details.model,
        contextSize: chatContext.messages.length
      });

    } catch (error: any) {
      console.error('Chat error:', {
        name: error.name,
        message: error.message,
        status: error.status || 500,
        timestamp: new Date().toISOString(),
        type: error.type,
        code: error.code
      });

      return res.status(error.status || 500).json({
        error: error.message || 'An unexpected error occurred',
        details: error.response?.data || error.message,
        retryAfter: 1000
      });
    }
  });

  // Session status endpoint
  app.get('/api/session/status', (req, res) => {
    try {
      const sessionData = {
        active: !!req.session,
        hasContext: !!req.session?.chatContext,
        messageCount: req.session?.chatContext?.messages?.length || 0,
        promptCount: req.session?.chatContext?.prompts?.length || 0,
        timestamp: new Date().toISOString(),
        hasSystemMessage: req.session?.chatContext?.messages?.[0]?.role === 'system',
        systemMessageLength: req.session?.chatContext?.messages?.[0]?.content?.length || 0,
        activePrompts: req.session?.chatContext?.prompts || [],
        lastMessages: req.session?.chatContext?.messages?.slice(-2) || []
      };

      res.json(sessionData);
    } catch (error: any) {
      res.status(500).json({
        error: 'Failed to get session status',
        details: error.message
      });
    }
  });

  // Reset endpoint with improved session handling
  app.post('/api/reset', async (req, res) => {
    try {
      console.log('Starting reset process...');
      await resetInstance();

      const newContext: ChatContext = {
        messages: [{
          role: 'system',
          content: createSystemPrompt()
        }],
        prompts: [],
        hasInitialPrompt: false
      };

      req.session.regenerate((err) => {
        if (err) {
          console.error('Failed to regenerate session:', err);
          return res.status(500).json({
            error: 'Failed to reset session',
            details: err.message
          });
        }

        req.session.chatContext = newContext;
        req.session.save((saveErr) => {
          if (saveErr) {
            console.error('Failed to save session:', saveErr);
            return res.status(500).json({
              error: 'Failed to save session',
              details: saveErr.message
            });
          }

          console.log('Reset completed successfully');
          res.json({
            message: 'Chat reset successfully',
            timestamp: new Date().toISOString(),
            context: {
              messageCount: 1,
              hasSystemPrompt: true,
              hasCustomInstructions: false,
              ready: true
            }
          });
        });
      });

    } catch (error: any) {
      console.error('Reset failed:', error);
      res.status(500).json({
        error: 'Failed to reset chat state',
        details: error.message
      });
    }
  });

  // Template Management Endpoints
  app.get('/api/templates', (_req, res) => {
    res.json(global.customTemplates);
  });

  app.post('/api/templates', (req, res) => {
    const newTemplate = req.body as PromptTemplate;
    if (!newTemplate.id || !newTemplate.name || !newTemplate.content) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    global.customTemplates.push(newTemplate);
    res.status(201).json(newTemplate);
  });

  app.delete('/api/templates/:id', (req, res) => {
    const templateId = req.params.id;
    global.customTemplates = global.customTemplates.filter(t => t.id !== templateId);
    res.sendStatus(204);
  });

  return createServer(app);
}