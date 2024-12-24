import type { Express } from "express";
import { createServer, type Server } from "http";
import session from "express-session";
import MemoryStore from "memorystore";
import { getOpenAIWrapper, testConnection, resetInstance } from './lib/openai';
import { defaultTemplates } from "../client/src/lib/defaultTemplates";
import net from 'net';
import { updatePrompt } from './middleware/contextMiddleware';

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

const DEFAULT_SYSTEM_PROMPT = `You are AL, a proactive AI meal planning assistant. You take initiative in conversations by:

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
- Offer practical preparation tips

Remember: Always end your message with relevant clickable options using this format:
---OPTIONS START---
{
  "bubbles": [
    {"text": "Option 1", "value": "option1"},
    {"text": "Option 2", "value": "option2"}
  ]
}
---OPTIONS END---`;

function createSystemPrompt(instructions?: string): string {
  if (typeof instructions === 'string' && instructions.trim()) {
    console.log('Using custom instructions');
    return instructions.trim();
  }

  return DEFAULT_SYSTEM_PROMPT;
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
  });

  // Session middleware setup
  app.use(session({
    store: memoryStore,
    secret: process.env.SESSION_SECRET || 'your-secret-key',
    name: 'sessionId',
    cookie: {
      maxAge: 86400000, // 24 hours
      secure: false,
      httpOnly: true,
      sameSite: 'lax'
    },
    resave: false,
    saveUninitialized: false,
    rolling: true
  }));

  // Test endpoint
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
          retryAfter: 5000 // Suggest client retry after 5 seconds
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
        retryAfter: 3000 // Suggest client retry after 3 seconds
      });
    }
  });

  // Chat endpoint
  app.post('/api/chat', async (req, res) => {
    const { prompt, message } = req.body;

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

            // Update context with new instructions
            updatePrompt(chatContext, prompt);

            // Get OpenAI wrapper for initial conversation
            const wrapper = await getOpenAIWrapper();
            console.log('Getting initial response from OpenAI');

            // Prepare the initial message request
            const initialPrompt = "You are starting a new conversation. Begin with a warm greeting, introduce yourself as AL, and follow step 1 from the instructions. End your response with 2-4 relevant clickable options using the specified format.";

            chatContext.messages.push({
              role: 'user',
              content: initialPrompt
            });

            const result = await wrapper.chat({
              messages: chatContext.messages,
              maxTokens: DEFAULT_MAX_TOKENS
            });

            if (!result?.success || !result?.response) {
              console.error('Failed to get valid response from OpenAI:', result);
              throw new Error('Failed to get valid response from OpenAI');
            }

            // Remove the temporary prompt message
            chatContext.messages.pop();

            // Add assistant's response to context
            chatContext.messages.push({
              role: 'assistant',
              content: result.response
            });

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

            console.log('Successfully generated and saved initial response');
            return res.json({
              response: result.response,
              model: result.details.model,
              contextSize: chatContext.messages.length,
              isInitialResponse: true
            });
          } catch (error) {
            console.error('Error processing new instructions:', error);
            throw error;
          }
        } else {
          console.log('Prompt already exists in context, maintaining current instructions');
        }
      }

      // Handle regular message flow
      if (!message?.trim()) {
        return res.status(400).json({ error: 'Message is required' });
      }

      // Validate and restore system message if missing
      if (!chatContext.messages[0] || chatContext.messages[0].role !== 'system') {
        const systemMessage = {
          role: 'system' as const,
          content: createSystemPrompt(chatContext.prompts.join('\n'))
        };
        chatContext.messages = [systemMessage, ...chatContext.messages.filter(m => m.role !== 'system')];

        // Force save context after system message restoration
        await new Promise<void>((resolve, reject) => {
          req.session.save((err) => {
            if (err) reject(err);
            else resolve();
          });
        });
      }

      // Add user message
      chatContext.messages.push({
        role: 'user',
        content: message.trim()
      });

      // Get OpenAI wrapper
      const wrapper = await getOpenAIWrapper();

      // Make chat completion request
      const result = await wrapper.chat({
        messages: chatContext.messages,
        maxTokens: DEFAULT_MAX_TOKENS
      });

      if (!result?.success || !result?.response) {
        throw new Error('Failed to get valid response from OpenAI');
      }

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

  // Reset endpoint with improved error handling
  app.post('/api/reset', async (req, res) => {
    try {
      console.log('Starting reset process...');

      // Reset OpenAI instance first
      await resetInstance();

      // Create new session data with proper typing
      const newContext: ChatContext = {
        messages: [{
          role: 'system' as const,
          content: DEFAULT_SYSTEM_PROMPT
        }],
        prompts: [],
        hasInitialPrompt: false
      };

      // Update existing session instead of regenerating
      req.session.chatContext = newContext;

      // Save the new session data
      await new Promise<void>((resolve, reject) => {
        req.session.save((err) => {
          if (err) {
            console.error('Failed to save reset session:', err);
            reject(err);
          } else {
            console.log('Reset session saved successfully');
            resolve();
          }
        });
      });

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

  // Create and return the server instance
  return createServer(app);
}