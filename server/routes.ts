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

// Add type declarations for global customTemplates
declare global {
  var customTemplates: PromptTemplate[];
}

// Initialize custom templates if not exists
if (typeof global.customTemplates === 'undefined') {
  global.customTemplates = [];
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

// Default tokens for chat completions
const DEFAULT_MAX_TOKENS = 500;

function createSystemPrompt(instructions?: string): string {
  if (!instructions?.trim()) {
    return ''; // Return empty string if no custom instructions provided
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
      path: '/',
      originalMaxAge: 86400000
    },
    resave: true, // Changed to true to ensure session is saved
    saveUninitialized: true, // Changed to true to ensure new sessions are saved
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

  // Chat endpoint with enhanced logging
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

            // Update context with new instructions
            updatePrompt(chatContext, prompt);

            // Get OpenAI wrapper for initial conversation
            const wrapper = await getOpenAIWrapper();
            console.log('Getting initial response from OpenAI');

            // Modified initial prompt to encourage more natural conversation
            const initialPrompt = `You are starting a new conversation. Your name is AL. Begin with a warm, natural greeting and ask what the user would like to discuss. 

When offering choices or suggestions, ALWAYS use interactive response bubbles in this specific JSON format:

{"text": "Option 1", "value": "option_1", "style": "default"}
{"text": "Option 2", "value": "option_2", "style": "default"}

For example:
{"text": "Yes, I'd like that", "value": "yes", "style": "default"}
{"text": "No, something else", "value": "no", "style": "default"}

Guidelines for response bubbles:
1. Each option MUST be a separate JSON object on its own line
2. Always include text, value, and style fields
3. Do not use bullet points or other formats
4. Keep responses natural but ensure options are in correct JSON format
5. Only use response bubbles when offering specific choices`;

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

            console.log('OpenAI Response:', result.response);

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

      console.log('Sending message to OpenAI:', {
        message: message,
        contextSize: chatContext.messages.length,
        lastUserMessage: message
      });

      // Remind AI to maintain natural conversation
      const conversationPrompt = `Remember to:
1. Keep conversation natural and engaging
2. When offering choices, ALWAYS use this exact JSON format:
{"text": "Option text", "value": "option_value", "style": "default"}

3. Each option must be a separate JSON object on its own line
4. Include all three fields: text, value, and style
5. Only use response bubbles for specific choices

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

      console.log('Received response from OpenAI:', result.response);

      // Remove the temporary system prompt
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

  // Reset endpoint with improved session handling
  app.post('/api/reset', async (req, res) => {
    try {
      console.log('Starting reset process...');

      // Reset OpenAI instance first
      await resetInstance();

      // Create new session data
      const newContext: ChatContext = {
        messages: [{
          role: 'system' as const,
          content: createSystemPrompt()
        }],
        prompts: [],
        hasInitialPrompt: false
      };

      // Regenerate session
      req.session.regenerate((err) => {
        if (err) {
          console.error('Failed to regenerate session:', err);
          return res.status(500).json({
            error: 'Failed to reset session',
            details: err.message
          });
        }

        // Set new context
        req.session.chatContext = newContext;

        // Save session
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

  // Create and return the server instance
  return createServer(app);
}