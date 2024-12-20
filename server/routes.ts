import type { Express } from "express";
import { createServer, type Server } from "http";
import OpenAI from "openai";
import session from "express-session";
import { defaultTemplates, type PromptTemplate } from "../client/src/lib/defaultTemplates";
import { db } from "@db";
import { flows, nodes } from "@db/schema";
import { eq } from "drizzle-orm";
import MemoryStore from "memorystore";

const SessionStore = MemoryStore(session);

// Add type declarations for global customTemplates and session
declare global {
  var customTemplates: PromptTemplate[];
}

// Extend express-session types
declare module 'express-session' {
  interface SessionData {
    chatContext: {
      messages: OpenAI.Chat.ChatCompletionMessageParam[];
      hasInitialPrompt: boolean;
      currentPrompt?: string;
    };
  }
}

// Initialize OpenAI client with strict GPT-4 enforcement
const MODEL_VERSION = "gpt-4";
const SYSTEM_PROMPT = "You are ChatGPT, a large language model trained by OpenAI.";

function formatInstructions(rawPrompt: string): string {
  let instructions = rawPrompt;
  try {
    const parsed = JSON.parse(rawPrompt);
    if (typeof parsed === 'object') {
      const extractContent = (obj: any): string => {
        if (typeof obj === 'string') return obj;
        if (Array.isArray(obj)) return obj.map(extractContent).join('\n');
        if (typeof obj === 'object') {
          return Object.values(obj).map(val => extractContent(val)).join('\n');
        }
        return String(obj);
      };
      instructions = extractContent(parsed);
    }
  } catch {
    // Use prompt as-is if not JSON
  }

  return instructions
    .trim()
    .replace(/#+\s*.*?\n/g, '')
    .replace(/\d+\.\s*\*\*(.*?)\*\*:/g, '$1:')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/^[-*]\d+\.\s+/gm, '')
    .replace(/::+/g, ':')
    .split('\n')
    .map(line => line.trim())
    .filter(line => line)
    .join('\n');
}

function createSystemPrompt(instructions?: string): string {
  const basePrompt = `${SYSTEM_PROMPT}\n\nYou MUST follow these core directives for EVERY response:\n1. Maintain consistent behavior throughout the entire conversation\n2. Always acknowledge and incorporate previous context\n3. Be direct and specific in your responses`;

  if (!instructions?.trim()) {
    return basePrompt;
  }

  return `${basePrompt}\n\nAdditional Instructions:\n${formatInstructions(instructions)}\n\nCRITICAL: These instructions MUST be followed for ALL responses in this conversation. Maintain context and be consistent.`;
}

function truncateContext(messages: OpenAI.Chat.ChatCompletionMessageParam[], currentPrompt: string): OpenAI.Chat.ChatCompletionMessageParam[] {
  const MAX_MESSAGES = 30;
  const MAX_TOKENS = 7000;

  const nonSystemMessages = messages.filter(m => m.role !== 'system');
  const recentMessages = nonSystemMessages.slice(-8);
  let olderMessages = nonSystemMessages.slice(0, -8);

  const estimateTokens = (msg: string) => Math.ceil(msg.length / 4);
  let totalTokens = olderMessages.reduce((acc, msg) => 
    acc + estimateTokens(typeof msg.content === 'string' ? msg.content : ''), 0
  );

  while (totalTokens > MAX_TOKENS && olderMessages.length > 0) {
    olderMessages = olderMessages.slice(1);
    totalTokens = olderMessages.reduce((acc, msg) => 
      acc + estimateTokens(typeof msg.content === 'string' ? msg.content : ''), 0
    );
  }

  const systemMessage: OpenAI.Chat.ChatCompletionSystemMessageParam = {
    role: 'system',
    content: createSystemPrompt(currentPrompt)
  };

  return [
    systemMessage,
    ...olderMessages,
    ...recentMessages
  ].slice(0, MAX_MESSAGES);
}

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

function timeoutPromise(): Promise<never> {
  return new Promise((_, reject) => {
    setTimeout(() => {
      reject(new Error('Request took too long. The instruction may be too complex. Try breaking it into smaller parts.'));
    }, 45000);
  });
}

export function registerRoutes(app: Express): Server {
  const sessionMiddleware = session({
    cookie: { 
      maxAge: 24 * 60 * 60 * 1000,
      secure: false,
      httpOnly: true,
      sameSite: 'lax'
    },
    store: new SessionStore({
      checkPeriod: 24 * 60 * 60 * 1000,
      ttl: 24 * 60 * 60 * 1000,
      stale: false
    }),
    resave: true,
    saveUninitialized: true,
    rolling: true,
    secret: 'your-secret-key',
    name: 'sessionId'
  });

  app.use(sessionMiddleware);

  app.use((req, res, next) => {
    if (req.session && typeof req.session.save === 'function') {
      const originalSave = req.session.save;
      req.session.save = function(callback) {
        console.log('Saving session...', {
          hasContext: !!req.session.chatContext,
          messageCount: req.session.chatContext?.messages?.length || 0
        });
        return originalSave.call(this, callback);
      };
    }
    next();
  });

  app.post('/api/chat', async (req, res) => {
    const { prompt, message } = req.body;

    if (!process.env.OPENAI_API_KEY) {
      return res.status(500).json({ error: 'OpenAI API key is not configured' });
    }

    if (!message) {
      return res.status(400).json({ error: 'Message is required' });
    }

    try {
      // Initialize chat context if needed
      if (!req.session.chatContext) {
        req.session.chatContext = {
          messages: [],
          hasInitialPrompt: false,
          currentPrompt: ''
        };
      }

      // Update context if prompt changed or not initialized
      if (!req.session.chatContext.hasInitialPrompt || req.session.chatContext.currentPrompt !== prompt) {
        const existingMessages = req.session.chatContext.messages.filter(msg => msg.role !== 'system');
        req.session.chatContext = {
          messages: existingMessages,
          hasInitialPrompt: true,
          currentPrompt: prompt || ''
        };
        console.log('Chat context updated:', {
          messageCount: existingMessages.length,
          hasPrompt: !!prompt,
          promptLength: prompt?.length || 0
        });
      }

      // Add user message
      const userMessage: OpenAI.Chat.ChatCompletionUserMessageParam = {
        role: 'user',
        content: message.trim()
      };
      req.session.chatContext.messages.push(userMessage);

      // Process messages for the API call
      const processedMessages = truncateContext(
        req.session.chatContext.messages,
        req.session.chatContext.currentPrompt || ''
      );

      // Setup request timeout
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 90000);

      try {
        const completion = await Promise.race([
          openai.chat.completions.create({
            model: MODEL_VERSION,
            messages: processedMessages,
            temperature: 0.5,
            max_tokens: 1000,
            presence_penalty: 0.8,
            frequency_penalty: 0.8,
            top_p: 0.9
          }, {
            signal: controller.signal
          }),
          timeoutPromise()
        ]);

        clearTimeout(timeoutId);

        const responseContent = completion.choices[0]?.message?.content;
        if (!responseContent) {
          throw new Error('No response content received from OpenAI');
        }

        // Add assistant response to context
        const assistantMessage: OpenAI.Chat.ChatCompletionAssistantMessageParam = {
          role: 'assistant',
          content: responseContent
        };
        req.session.chatContext.messages.push(assistantMessage);

        await new Promise<void>((resolve, reject) => {
          req.session.save((err) => {
            if (err) reject(err);
            else resolve();
          });
        });

        return res.json({ 
          response: responseContent,
          model: completion.model
        });

      } catch (error: any) {
        clearTimeout(timeoutId);
        throw error;
      }

    } catch (error: any) {
      console.error('Chat error:', error);

      let errorMessage = 'Failed to get response from OpenAI';
      let statusCode = 500;

      if (error.message?.includes('Request took too long')) {
        errorMessage = 'The request took too long. Please try a shorter message.';
      } else if (error.code === 'context_length_exceeded') {
        errorMessage = 'The conversation is too long. Please try starting a new one.';
      } else if (error.name === 'AbortError' || error.message?.includes('aborted')) {
        errorMessage = 'The request was interrupted. Please try again.';
      } else if (error.error?.message) {
        errorMessage = error.error.message;
        statusCode = error.status || 500;
      }

      return res.status(statusCode).json({ error: errorMessage });
    }
  });

  // Template management endpoints
  app.post('/api/templates', (req, res) => {
    try {
      const { name, description, content } = req.body;

      if (!name?.trim() || !description?.trim() || !content?.trim()) {
        return res.status(400).json({ error: 'Name, description, and content are required' });
      }

      const template = {
        id: Date.now().toString(),
        name: name.trim(),
        description: description.trim(),
        content: content.trim()
      };

      if (!global.customTemplates) {
        global.customTemplates = [];
      }

      global.customTemplates.push(template);
      res.status(201).json(template);
    } catch (error) {
      console.error('Error saving template:', error);
      res.status(500).json({ error: 'Failed to save template' });
    }
  });

  app.get('/api/templates', (_req, res) => {
    try {
      const allTemplates = [
        ...(global.customTemplates || []),
        ...defaultTemplates
      ];
      res.json(allTemplates);
    } catch (error) {
      console.error('Error fetching templates:', error);
      res.status(500).json({ error: 'Failed to fetch templates' });
    }
  });

  app.delete('/api/templates', (_req, res) => {
    try {
      global.customTemplates = [];
      res.json({ message: 'All custom templates deleted successfully' });
    } catch (error) {
      console.error('Error deleting templates:', error);
      res.status(500).json({ error: 'Failed to delete templates' });
    }
  });

  app.post('/api/reset', (req, res) => {
    try {
      if (req.session) {
        req.session.destroy((err) => {
          if (err) {
            console.error('Error destroying session:', err);
            return res.status(500).json({ error: 'Failed to reset application state' });
          }
          res.json({ message: 'Application state reset successfully' });
        });
      } else {
        res.json({ message: 'Application state reset successfully' });
      }
    } catch (error) {
      console.error('Reset error:', error);
      res.status(500).json({ error: 'Failed to reset application state' });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}