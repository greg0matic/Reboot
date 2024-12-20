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

const truncateContext = (messages: OpenAI.Chat.ChatCompletionMessageParam[]) => {
  const MAX_MESSAGES = 20; // Increased max messages
  const MAX_TOKENS = 6000; // Increased token limit

  // Always keep system and last two messages
  const systemMessages = messages.filter(m => m.role === 'system');
  const lastTwoMessages = messages.slice(-2);
  let workingMessages = messages.filter(m => 
    m.role !== 'system' && 
    !lastTwoMessages.includes(m)
  );

  let totalTokens = workingMessages.reduce((acc, msg) => 
    acc + Math.ceil((msg.content?.toString().length || 0) / 4), 0
  );

  while ((workingMessages.length > MAX_MESSAGES || totalTokens > MAX_TOKENS) && workingMessages.length > 0) {
    workingMessages = workingMessages.slice(1);
    totalTokens = workingMessages.reduce((acc, msg) => 
      acc + Math.ceil((msg.content?.toString().length || 0) / 4), 0
    );
  }

  return [...systemMessages, ...workingMessages, ...lastTwoMessages];
};

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const verifyGPT4Response = (response: string): boolean => {
  // Only verify for explicit version queries to avoid false positives
  const lowerResponse = response.toLowerCase();
  const isExplicitVersionMention = lowerResponse.includes('gpt-3') || 
                                  lowerResponse.includes('gpt3') ||
                                  lowerResponse.includes('3.5');
  return !isExplicitVersionMention || lowerResponse.includes('gpt-4');
};

export function registerRoutes(app: Express): Server {
  const sessionMiddleware = session({
    cookie: { 
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
      secure: false, // Allow non-HTTPS for development
      httpOnly: true,
      sameSite: 'lax'
    },
    store: new SessionStore({
      checkPeriod: 24 * 60 * 60 * 1000, // Cleanup expired sessions
      ttl: 24 * 60 * 60 * 1000,
      stale: false
    }),
    resave: true, // Save session on every request
    saveUninitialized: true, // Save new sessions
    rolling: true, // Reset expiration on each request
    secret: 'your-secret-key',
    name: 'sessionId'
  });

  app.use(sessionMiddleware);

  // Debug session handling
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
      if (!req.session.chatContext) {
        req.session.chatContext = {
          messages: [],
          hasInitialPrompt: false
        };
      }

      // Process and apply instructions, ensuring they persist throughout the conversation
      if (prompt?.trim()) {
        let instructions = prompt;
        try {
          const parsed = JSON.parse(prompt);
          if (typeof parsed === 'object') {
            const extractContent = (obj: any): string => {
              if (typeof obj === 'string') return obj;
              if (Array.isArray(obj)) return obj.map(extractContent).join('\n');
              if (typeof obj === 'object') {
                return Object.values(obj)
                  .map(val => extractContent(val))
                  .join('\n');
              }
              return String(obj);
            };
            instructions = extractContent(parsed);
          }
        } catch {
          // Use prompt as-is if not JSON
          instructions = prompt;
        }

        const cleanInstructions = instructions
          .trim()
          .replace(/#+\s*.*?\n/g, '')
          .replace(/\d+\.\s*\*\*(.*?)\*\*:/g, '$1:')
          .replace(/\*\*(.*?)\*\*/g, '$1')
          .replace(/^[-*]\d+\.\s+/gm, '')
          .replace(/::+/g, ':')
          .split('\n')
          .map((line: string) => line.trim())
          .filter((line: string) => line)
          .join('\n');

        const combinedSystemPrompt = `${SYSTEM_PROMPT}

Additional Instructions:
${cleanInstructions}

Important: These instructions must be followed for ALL responses in this conversation.`;
        
        // Initialize or update chat context while preserving conversation history
        if (!req.session.chatContext || !req.session.chatContext.hasInitialPrompt || req.session.chatContext.currentPrompt !== prompt) {
          const existingMessages = (req.session.chatContext?.messages || []).filter(msg => msg.role !== 'system');
          req.session.chatContext = {
            messages: [
              { role: "system", content: combinedSystemPrompt },
              ...existingMessages
            ],
            hasInitialPrompt: true,
            currentPrompt: prompt
          };
          
          // Log context updates for debugging
          console.log(`Chat context updated with new instructions. Context size: ${req.session.chatContext.messages.length} messages`);
        }

        // Ensure system message is always present and up-to-date
        const systemMessageIndex = req.session.chatContext.messages.findIndex(msg => msg.role === 'system');
        if (systemMessageIndex === -1) {
          req.session.chatContext.messages.unshift({ role: "system", content: combinedSystemPrompt });
        } else {
          req.session.chatContext.messages[systemMessageIndex].content = combinedSystemPrompt;
        }
      } else if (!req.session.chatContext.hasInitialPrompt) {
        req.session.chatContext.messages = [
          { role: "system", content: SYSTEM_PROMPT }
        ];
        req.session.chatContext.hasInitialPrompt = true;
      }

      // Add user message and save session
      req.session.chatContext.messages.push({
        role: "user",
        content: message.trim()
      });

      // Save after adding user message
      await new Promise<void>((resolve, reject) => {
        req.session.save((err) => {
          if (err) reject(err);
          else resolve();
        });
      });

      req.session.chatContext.messages = truncateContext(req.session.chatContext.messages);

      // Save after truncating
      await new Promise<void>((resolve, reject) => {
        req.session.save((err) => {
          if (err) reject(err);
          else resolve();
        });
      });

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 90000); // 90 second timeout for longer discussions

      // Ensure we're using the complete context for each request
      const messages = req.session.chatContext.messages;
      console.log(`Sending chat completion with ${messages.length} messages in context`);
      
      const completionPromise = openai.chat.completions.create({
        model: MODEL_VERSION,
        messages: messages,
        temperature: 0.7,
        max_tokens: 1000,
        presence_penalty: 0.6, // Increased to encourage more context-aware responses
        frequency_penalty: 0.6, // Increased to encourage more diverse responses
        top_p: 0.95
      }, {
        signal: controller.signal
      });

      try {
        const completion = await Promise.race([completionPromise, timeoutPromise()]) as OpenAI.Chat.ChatCompletion;
        clearTimeout(timeoutId);

        const responseContent = completion.choices[0]?.message?.content;
        if (!responseContent) {
          throw new Error('No response content received from OpenAI');
        }

        const isVersionQuery = message.toLowerCase().includes('version') || 
                           message.toLowerCase().includes('what are you') ||
                           message.toLowerCase().includes('which model');

        if (isVersionQuery && !verifyGPT4Response(responseContent)) {
          throw new Error('Invalid model identification in response');
        }

        // Process response for clickable options
        const options = [];
        const questionMatch = responseContent.match(/(?:\?|(?:could you|can you|please|would you).+?)\s*$/i);
        const hasQuestion = !!questionMatch;

        if (hasQuestion) {
          const optionMatches = responseContent.match(/(?:^|\n)(?:\d+\.|•|-)\s+([^\n]+)/g) || [];
          const quotedOptions = responseContent.match(/["']([^"']+)["']/g) || [];

          optionMatches.forEach(match => {
            const clean = match.replace(/^\d+\.|•|-\s+/, '').trim();
            options.push({ label: clean, value: clean });
          });

          quotedOptions.forEach(match => {
            const clean = match.replace(/["']/g, '').trim();
            options.push({ label: clean, value: clean });
          });
        }

        req.session.chatContext.messages.push({
          role: "assistant",
          content: responseContent
        });

        await new Promise<void>((resolve, reject) => {
          req.session.save((err) => {
            if (err) reject(err);
            else resolve();
          });
        });

        return res.json({ 
          response: responseContent,
          model: completion.model,
          options: options.length > 0 ? options : undefined
        });

      } catch (error: any) {
        console.error('OpenAI API Error:', error);
        
        let errorMessage = 'Failed to get response from OpenAI';
        let statusCode = 500;

        if (error.message?.includes('Request took too long')) {
          errorMessage = 'The instruction is too long for processing. Please try breaking it into smaller, more focused instructions.';
        } else if (error.code === 'context_length_exceeded') {
          errorMessage = 'The instruction is too long. Please try a shorter version focusing on key points.';
        } else if (error.name === 'AbortError' || error.message?.includes('aborted')) {
          errorMessage = 'The request was interrupted. Please try again with a shorter response or wait a moment.';
        } else if (error.error?.message) {
          errorMessage = error.error.message;
          statusCode = error.status || 500;
        } else if (error.message) {
          errorMessage = error.message;
        }

        return res.status(statusCode).json({ error: errorMessage });
      }
    } catch (error) {
      console.error('Unexpected error:', error);
      return res.status(500).json({ error: 'An unexpected error occurred' });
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

  app.delete('/api/templates/:id', (req, res) => {
    try {
      const templateId = req.params.id;

      if (!global.customTemplates) {
        global.customTemplates = [];
      }

      const initialLength = global.customTemplates.length;
      global.customTemplates = global.customTemplates.filter(t => t.id !== templateId);

      if (global.customTemplates.length === initialLength) {
        return res.status(404).json({ error: 'Template not found' });
      }

      res.json({ message: 'Template deleted successfully' });
    } catch (error) {
      console.error('Error deleting template:', error);
      res.status(500).json({ error: 'Failed to delete template' });
    }
  });

  // Flow management endpoints
  app.post('/api/flows', async (req, res) => {
    try {
      const { name, description, nodes: flowNodes } = req.body;

      if (!name || !flowNodes?.length) {
        return res.status(400).json({ error: 'Name and nodes are required' });
      }

      const flow = await db.transaction(async (tx) => {
        const [newFlow] = await tx.insert(flows).values({
          name,
          description,
        }).returning();

        const nodePromises = flowNodes.map((node: any, index: number) => {
          return tx.insert(nodes).values({
            flowId: newFlow.id,
            type: node.type,
            content: node.content,
            order: index,
          });
        });

        await Promise.all(nodePromises);
        return newFlow;
      });

      res.status(201).json(flow);
    } catch (error) {
      console.error('Error saving flow:', error);
      res.status(500).json({ error: 'Failed to save flow' });
    }
  });

  app.get('/api/flows', async (_req, res) => {
    try {
      const allFlows = await db.query.flows.findMany({
        with: {
          nodes: true,
        },
      });

      res.json(allFlows);
    } catch (error) {
      console.error('Error fetching flows:', error);
      res.status(500).json({ error: 'Failed to fetch flows' });
    }
  });

  app.post('/api/flows/:id/test', async (req, res) => {
    try {
      const flowId = parseInt(req.params.id);
      const flow = await db.query.flows.findFirst({
        where: eq(flows.id, flowId),
        with: {
          nodes: true,
        },
      });

      if (!flow) {
        return res.status(404).json({ error: 'Flow not found' });
      }

      const sortedNodes = flow.nodes.sort((a, b) => a.order - b.order);
      const responses: string[] = [];

      for (const node of sortedNodes) {
        if (node.type === 'assistant') {
          const systemPrompt = node.content 
            ? `${SYSTEM_PROMPT}\n\nAdditional Instructions:\n${node.content}`
            : SYSTEM_PROMPT;

          const completion = await openai.chat.completions.create({
            model: MODEL_VERSION,
            messages: [
              { role: "system", content: systemPrompt },
              { role: "user", content: node.content }
            ],
            temperature: 0.2,
            max_tokens: 150,
            presence_penalty: 1.0,
            frequency_penalty: 1.0,
          });

          responses.push(completion.choices[0]?.message?.content || '');
        } else {
          responses.push(node.content);
        }
      }

      res.json({ responses });
    } catch (error) {
      console.error('Error testing flow:', error);
      res.status(500).json({ error: 'Failed to test flow' });
    }
  });

  // Add reset endpoint to clear session and context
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

function timeoutPromise(): Promise<never> {
  return new Promise((_, reject) => {
    setTimeout(() => {
      reject(new Error('Request took too long. The instruction may be too complex. Try breaking it into smaller parts.'));
    }, 45000);
  });
}