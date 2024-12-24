import type { Express } from "express";
import { createServer, type Server } from "http";
import session from "express-session";
import MemoryStore from "memorystore";
import { getOpenAIWrapper, testConnection, resetInstance } from './lib/openai';
import { defaultTemplates } from "../client/src/lib/defaultTemplates";
import net from 'net';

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

const DEFAULT_SYSTEM_PROMPT = `You are a direct and efficient AI assistant.

BEHAVIOR RULES:
1. Respond directly to questions without greetings
2. Keep responses clear and concise
3. Maintain a natural conversational tone
4. Do not add any special formatting or structure to responses`;

function createSystemPrompt(instructions?: string | undefined): string {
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

  // Add session middleware with enhanced context preservation
  app.use((req, res, next) => {
    sessionMiddleware(req, res, async () => {
      try {
        // Initialize context with proper handling of custom instructions
        if (!req.session.chatContext || !req.session.chatContext.messages) {
          console.log('Initializing new chat context without custom instructions');
          req.session.chatContext = {
            messages: [{
              role: 'system',
              content: createSystemPrompt() // Will use default prompt
            }],
            prompts: [],
            hasInitialPrompt: false // Mark as false until custom instructions are added
          };

          // Force save to ensure context persistence
          await new Promise<void>((resolve, reject) => {
            req.session.save((err) => {
              if (err) {
                console.error('Failed to save initial context:', err);
                reject(err);
              } else {
                console.log('Initial context saved without custom instructions');
                resolve();
              }
            });
          });
        }

        // Validate context structure on every request
        const context = req.session.chatContext;
        if (!Array.isArray(context.messages) || context.messages.length === 0) {
          context.messages = [{
            role: 'system',
            content: createSystemPrompt()
          }];
        }
        if (!Array.isArray(context.prompts)) {
          context.prompts = [];
        }

        next();
      } catch (error) {
        next(error);
      }
    });
  });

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

  // Chat endpoint with enhanced context preservation
  app.post('/api/chat', async (req, res) => {
    const { prompt, message } = req.body;

    if (!message?.trim()) {
      return res.status(400).json({ error: 'Message is required' });
    }

    try {
      // Ensure chat context exists
      if (!req.session.chatContext) {
        throw new Error('Chat context not initialized');
      }

      const chatContext = req.session.chatContext;

      // Log incoming state
      console.log('Incoming chat context:', {
        messageCount: chatContext.messages.length,
        promptCount: chatContext.prompts?.length || 0,
        systemMessage: chatContext.messages[0]?.content.slice(0, 100)
      });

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

      // Enhanced context management with priority for custom instructions
      if (prompt && typeof prompt === 'string') {
        console.log('Processing new prompt:', {
          hasExistingPrompts: chatContext.prompts.length > 0,
          isNewPrompt: !chatContext.prompts.includes(prompt),
          promptType: typeof prompt,
          promptLength: prompt.length
        });

        // For new prompts, replace the entire system message
        if (!chatContext.prompts.includes(prompt)) {
          // Reset prompts if this is our first custom instruction
          if (!chatContext.hasInitialPrompt) {
            console.log('First custom instruction detected, resetting prompt array');
            chatContext.prompts = [];
          }

          chatContext.prompts.push(prompt);

          // Use the custom instructions directly as the system message
          const systemMessage = {
            role: 'system' as const,
            content: createSystemPrompt(prompt) // Will prioritize custom instructions
          };

          // Clear existing conversation if this is our first custom instruction
          const existingMessages = chatContext.hasInitialPrompt
            ? chatContext.messages.filter(m => m.role !== 'system')
            : [];

          console.log('Updating context with custom instructions:', {
            existingMessagesPreserved: existingMessages.length,
            isFirstCustomInstruction: !chatContext.hasInitialPrompt,
            systemMessageLength: systemMessage.content.length
          });

          // Update the context with new system message
          chatContext.messages = [systemMessage, ...existingMessages];
          chatContext.hasInitialPrompt = true;

          // Force save the updated context
          await new Promise<void>((resolve, reject) => {
            req.session.save((err) => {
              if (err) {
                console.error('Failed to save context with custom instructions:', err);
                reject(err);
              } else {
                console.log('Successfully updated context with custom instructions');
                resolve();
              }
            });
          });
        } else {
          console.log('Prompt already exists in context, maintaining current custom instructions');
        }
      }

      // Log the full context state for debugging
      console.log('Current context state:', {
        messageCount: chatContext.messages.length,
        promptCount: chatContext.prompts.length,
        hasSystemMessage: chatContext.messages[0]?.role === 'system',
        recentMessages: chatContext.messages.slice(-2).map(m => ({
          role: m.role,
          contentPreview: m.content.slice(0, 50) + '...'
        }))
      });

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

      // Make chat completion request with retries
      let attempts = 0;
      const maxAttempts = 3;
      const baseDelay = 1000; // 1 second

      let result;
      while (attempts < maxAttempts) {
        try {
          console.log('Attempting OpenAI request:', {
            attempt: attempts + 1,
            messageCount: chatContext.messages.length
          });

          console.log('Sending request to OpenAI:', {
            messageCount: chatContext.messages.length,
            systemMessage: chatContext.messages[0]?.content.slice(0, 100) + '...',
            lastUserMessage: message.trim()
          });

          result = await wrapper.chat({
            messages: chatContext.messages,
            maxTokens: DEFAULT_MAX_TOKENS
          });

          console.log('Raw OpenAI response:', {
            success: result?.success,
            responsePreview: result?.response?.slice(0, 100) + '...'
          });

          if (!result?.success || !result?.response) {
            throw new Error('Failed to get valid response from OpenAI');
          }

          // If successful, break the retry loop
          console.log('OpenAI request successful on attempt:', attempts + 1);
          break; // Exit the retry loop on success
        } catch (error) {
          attempts++;
          console.error(`Chat completion failed attempt ${attempts}/${maxAttempts}:`, {
            error: error.message,
            name: error.name,
            status: error.status,
            timestamp: new Date().toISOString(),
            consecutiveFailures: attempts
          });

          // Log detailed error information
          console.error('Detailed error:', {
            error,
            lastMessage: message,
            contextSize: chatContext.messages.length,
            systemPrompt: chatContext.messages[0]?.content.slice(0, 200)
          });

          if (attempts === maxAttempts) {
            // Reset OpenAI instance on final failure
            await resetInstance();
            throw error;
          }

          // Exponential backoff delay
          const delay = baseDelay * Math.pow(2, attempts - 1);
          console.log(`Retry attempt ${attempts} after ${delay}ms delay`);
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }

      // Ensure we have a valid result after retries
      if (!result?.success || !result?.response) {
        throw new Error('Failed to get valid response after all retry attempts');
      }

      // Simple response validation
      const trimmedResponse = result.response.trim();
      if (!trimmedResponse) {
        console.error('Empty response received from AI');
        throw new Error('Failed to get meaningful response from AI');
      }

      // Use response as-is, no special formatting needed
      result.response = trimmedResponse;

      // Log the final response before sending
      console.log('Prepared response:', {
        responsePreview: result.response.slice(0, 100) + '...',
        hasOptions: true
      });

      // Add assistant response to context with enhanced logging
      chatContext.messages.push({
        role: 'assistant',
        content: result.response
      });

      // Force save context after adding response
      await new Promise<void>((resolve, reject) => {
        req.session.save((err) => {
          if (err) {
            console.error('Failed to save context after response:', err);
            reject(err);
          } else {
            // Log final context state
            console.log('Final chat context state:', {
              messageCount: chatContext.messages.length,
              promptCount: chatContext.prompts?.length || 0,
              messagesPreview: chatContext.messages.slice(-2).map(m => ({
                role: m.role,
                contentPreview: m.content.slice(0, 50) + '...'
              }))
            });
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

      // Reset OpenAI instance and clear any cached data
      await resetInstance();

      // Enhanced error messaging based on error type
      let errorMessage = 'Failed to process chat request';
      let statusCode = error.status || 500;

      if (error.name === 'TimeoutError' || error.code === 'ETIMEDOUT') {
        errorMessage = 'Request timed out. Please try again.';
        statusCode = 408;
      } else if (error.name === 'AbortError') {
        errorMessage = 'Request was aborted. Please try again with a shorter message.';
        statusCode = 499;
      } else if (error.message.includes('Failed to get valid response')) {
        errorMessage = 'Unable to get a valid response. Please start a new conversation.';
        statusCode = 502;
      }

      return res.status(statusCode).json({
        error: errorMessage,
        details: error.response?.data || error.message,
        retryAfter: 1000 // Suggest client retry after 1 second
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
      console.log('Initiating complete chat reset...');

      // Reset OpenAI instance first
      await resetInstance();

      // Destroy the current session completely
      await new Promise<void>((resolve, reject) => {
        req.session.destroy((err) => {
          if (err) {
            console.error('Failed to destroy session:', err);
            reject(err);
          }
          console.log('Existing session destroyed');
          resolve();
        });
      });

      // Create completely new session
      await new Promise<void>((resolve, reject) => {
        req.session.regenerate((err) => {
          if (err) {
            console.error('Failed to regenerate session:', err);
            reject(err);
          }
          console.log('New session generated');

          // Initialize fresh context with only default system prompt
          req.session.chatContext = {
            messages: [{
              role: 'system',
              content: DEFAULT_SYSTEM_PROMPT
            }],
            prompts: [], // Ensure custom prompts array is empty
            hasInitialPrompt: false // Ensure custom instruction flag is reset
          };

          console.log('New chat context initialized with:', {
            systemPrompt: DEFAULT_SYSTEM_PROMPT,
            promptCount: 0,
            hasCustomInstructions: false
          });

          // Force save the new clean session
          req.session.save((err) => {
            if (err) {
              console.error('Failed to save new session:', err);
              reject(err);
            }
            console.log('Clean session saved successfully');
            resolve();
          });
        });
      });

      // Verify the reset
      const verificationData = {
        hasContext: !!req.session?.chatContext,
        messageCount: req.session?.chatContext?.messages?.length || 0,
        promptCount: req.session?.chatContext?.prompts?.length || 0,
        systemPrompt: req.session?.chatContext?.messages?.[0]?.content || '',
        hasCustomInstructions: req.session?.chatContext?.hasInitialPrompt || false
      };

      console.log('Reset verification:', verificationData);

      // Send detailed success response
      res.json({
        message: 'Chat reset successfully',
        timestamp: new Date().toISOString(),
        context: {
          messageCount: 1,
          hasSystemPrompt: true,
          hasCustomInstructions: false,
          ready: true
        },
        verification: verificationData
      });
    } catch (error: any) {
      console.error('Reset failed:', error);
      res.status(500).json({
        error: 'Failed to reset chat state',
        details: error.message,
        recoverable: true,
        retryAfter: 1000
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

  // Find an available port in the range 5000-5050
  const findAvailablePort = async (startPort: number, endPort: number): Promise<number> => {
    const isPortAvailable = (port: number): Promise<boolean> => {
      return new Promise((resolve) => {
        const server = net.createServer()
          .once('error', () => {
            resolve(false);
          })
          .once('listening', () => {
            server.close();
            resolve(true);
          })
          .listen(port, '0.0.0.0');
      });
    };

    for (let port = startPort; port <= endPort; port++) {
      if (await isPortAvailable(port)) {
        return port;
      }
    }
    throw new Error('No available ports found');
  };

  // Initialize server
  findAvailablePort(5000, 5050)
    .then(port => {
      httpServer.listen(port, '0.0.0.0', () => {
        console.log(`Server listening on port ${port}`);
      });
    })
    .catch(error => {
      console.error('Failed to initialize server:', error);
      throw error;
    });

  return httpServer;
}