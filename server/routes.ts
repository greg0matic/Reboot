import type { Express } from "express";
import { createServer, type Server } from "http";
import session from "express-session";
import MemoryStore from "memorystore";
import { getOpenAIWrapper, testConnection, resetInstance } from './lib/openai';
import { defaultTemplates } from "../client/src/lib/defaultTemplates";

// Type definitions
interface PromptTemplate {
  id: string;
  name: string;
  description: string;
  content: string;
}

// Add type declarations for global customTemplates
declare global {
  var customTemplates: PromptTemplate[];
}

// Initialize custom templates if not exists
if (typeof global.customTemplates === 'undefined') {
  global.customTemplates = [];
}

// Default tokens for chat completions
const DEFAULT_MAX_TOKENS = 500;

const SYSTEM_PROMPT = `You are an AI assistant helping with mobile app development. Your responses should be focused and practical.

Rules:
1. Keep responses concise and clear
2. Focus on mobile development best practices
3. Provide specific, actionable suggestions
4. Always maintain conversation context`;

function createSystemPrompt(instructions?: string): string {
  const basePrompt = `${SYSTEM_PROMPT}

YOU MUST FOLLOW THESE FORMATTING RULES EXACTLY OR THE APPLICATION WILL BREAK:

1. Write your message in plain text only
2. NEVER use markdown, bullet points, or any special formatting
3. Add TWO newlines after your message
4. Then add these EXACT markers with this EXACT JSON structure:

---OPTIONS START---
{
  "bubbles": [
    {
      "text": "First option text here",
      "value": "first_option",
      "style": "default"
    },
    {
      "text": "Second option text here",
      "value": "second_option",
      "style": "default"
    }
  ]
}
---OPTIONS END---

❗️CRITICAL RULES❗️
- You MUST output the exact format above, including markers and JSON structure
- The JSON part MUST be valid and properly formatted
- ALWAYS include exactly this structure: {"bubbles": [{"text": "", "value": "", "style": "default"}]}
- NO bullet points, NO markdown, NO special formatting
- Include 2-4 options in every response
- ONLY return response in this format, no explanations or deviations`;

  if (!instructions?.trim()) {
    return basePrompt;
  }

  return `${basePrompt}\n\nAdditional Instructions:\n${instructions}\n\nCRITICAL: These instructions MUST be followed for ALL responses in this conversation. Maintain context and be consistent.`;
}

// Chat context type definitions
interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface ChatContext {
  messages: ChatMessage[];
  prompts: string[];
  hasInitialPrompt: boolean;
}

export function registerRoutes(app: Express): Server {
  const MemoryStoreConstructor = MemoryStore(session);
  const memoryStore = new MemoryStoreConstructor({
    checkPeriod: 86400000, // prune expired entries every 24h
    ttl: 86400000, // session TTL (24h)
    stale: false,
    dispose: (key) => {
      console.log('Session disposed:', key);
    },
    touch: (key) => {
      console.log('Session touched:', key);
    }
  });

  // Session middleware setup with improved configuration
  const sessionMiddleware = session({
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
    resave: false, // Only save session if data changed
    saveUninitialized: false, // Don't save empty sessions
    rolling: true, // Reset maxAge on every response
    proxy: true,
    unset: 'destroy'
  });

  // Add session middleware
  app.use((req, res, next) => {
    sessionMiddleware(req, res, () => {
      // Ensure session exists and initialize if needed
      if (!req.session.chatContext) {
        req.session.chatContext = {
          messages: [],
          prompts: [],
          hasInitialPrompt: false
        };
      }
      next();
    });
  });

  // Test endpoint
  app.get('/api/test-openai', async (_req, res) => {
    try {
      const result = await testConnection();
      return res.json(result);
    } catch (error: any) {
      console.error('Test endpoint error:', error);
      return res.status(500).json({
        success: false,
        error: 'Unexpected error during connection test',
        details: error
      });
    }
  });

  // Chat endpoint
  app.post('/api/chat', async (req, res) => {
    const { prompt, message } = req.body;

    if (!message?.trim()) {
      return res.status(400).json({ error: 'Message is required' });
    }

    // Initialize chat context if needed
    if (!req.session.chatContext) {
      req.session.chatContext = {
        messages: [],
        prompts: [],
        hasInitialPrompt: false
      };
    }

    try {
      const chatContext = req.session.chatContext;

      // Ensure system message exists
      if (!chatContext.messages[0] || chatContext.messages[0].role !== 'system') {
        const systemMessage = {
          role: 'system' as const,
          content: createSystemPrompt(prompt)
        };
        chatContext.messages = [systemMessage];
      }

      // Ensure chat context is properly initialized
      if (!chatContext.prompts) {
        chatContext.prompts = [];
      }
      if (!chatContext.messages) {
        chatContext.messages = [];
      }

      // Update prompt if provided
      if (prompt && !chatContext.prompts.includes(prompt)) {
        chatContext.prompts.push(prompt);
        // Create new system message with all accumulated prompts
        const combinedPrompt = chatContext.prompts.join('\n\nAdditional Instructions:\n');
        const systemMessage = {
          role: 'system' as const,
          content: createSystemPrompt(combinedPrompt)
        };
        
        // Update system message while preserving conversation
        const existingMessages = chatContext.messages.filter(m => m.role !== 'system');
        chatContext.messages = [systemMessage, ...existingMessages];
        chatContext.hasInitialPrompt = true;
      }
      
      // Ensure system message exists
      if (!chatContext.messages.some(m => m.role === 'system')) {
        const systemMessage = {
          role: 'system' as const,
          content: createSystemPrompt(chatContext.prompts.join('\n\nAdditional Instructions:\n'))
        };
        chatContext.messages = [systemMessage, ...chatContext.messages];
      }

      // Force session save after context update
      await new Promise<void>((resolve, reject) => {
        req.session.save((err) => {
          if (err) {
            console.error('Failed to save session after context update:', err);
            reject(err);
          } else {
            resolve();
          }
        });
      });

      // Add user message
      chatContext.messages.push({
        role: 'user',
        content: message.trim()
      });

      console.log('Chat context updated:', {
        messageCount: chatContext.messages.length,
        promptCount: chatContext.prompts?.length || 0,
        hasSystemMessage: chatContext.messages[0]?.role === 'system',
        systemMessagePreview: chatContext.messages[0]?.content?.slice(0, 100) + '...'
      });

      // Get OpenAI wrapper
      const wrapper = await getOpenAIWrapper();

      // Make chat completion request
      const result = await wrapper.chat({
        messages: chatContext.messages,
        maxTokens: DEFAULT_MAX_TOKENS
      });

      if (!result.success || !result.response) {
        throw new Error('Failed to get valid response from OpenAI');
      }

      // Validate response format
      if (!result.response.includes('---OPTIONS START---') || 
          !result.response.includes('---OPTIONS END---')) {
        console.log('Adding default options to incomplete response');
        result.response = `${result.response.trim()}\n\n---OPTIONS START---\n{\n  "bubbles": [\n    {\n      "text": "Continue",\n      "value": "continue",\n      "style": "default"\n    }\n  ]\n}\n---OPTIONS END---`;
      }

      // Add assistant response to context
      chatContext.messages.push({
        role: 'assistant',
        content: result.response
      });

      return res.json({
        response: result.response,
        model: result.details.model
      });

    } catch (error: any) {
      console.error('Chat error:', {
        name: error.name,
        message: error.message,
        status: error.status || 500
      });

      // Reset OpenAI instance on error
      await resetInstance();

      return res.status(error.status || 500).json({
        error: error.message || 'Failed to process chat request',
        details: error.response?.data || error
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

  // Reset endpoint
  app.post('/api/reset', async (req, res) => {
    try {
      req.session.chatContext = {
        messages: [],
        prompts: [],
        hasInitialPrompt: false
      };

      await resetInstance();

      res.json({
        message: 'Application state reset successfully',
        timestamp: new Date().toISOString()
      });
    } catch (error: any) {
      res.status(500).json({
        error: 'Failed to reset application state',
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


  const httpServer = createServer(app);
  return httpServer;
}