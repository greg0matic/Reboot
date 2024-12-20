import type { Express } from "express";
import { createServer, type Server } from "http";
import OpenAI from "openai";
import session from "express-session";
import { defaultTemplates, type PromptTemplate } from "../client/src/lib/defaultTemplates";
import { db } from "@db";
import { flows, nodes, type InsertFlow, type InsertNode } from "@db/schema";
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
  const MAX_MESSAGES = 10;
  const MAX_TOKENS = 4000; // Approximate token limit
  
  // Keep track of system message
  const systemMessage = messages.find(m => m.role === 'system');
  let workingMessages = messages.filter(m => m.role !== 'system');
  
  // Roughly estimate tokens (4 chars ≈ 1 token)
  let totalTokens = workingMessages.reduce((acc, msg) => acc + Math.ceil((msg.content?.length || 0) / 4), 0);
  
  // Trim messages if exceeding limits while preserving recent context
  while ((workingMessages.length > MAX_MESSAGES || totalTokens > MAX_TOKENS) && workingMessages.length > 2) {
    workingMessages = workingMessages.slice(1);
    totalTokens = workingMessages.reduce((acc, msg) => acc + Math.ceil((msg.content?.length || 0) / 4), 0);
  }
  
  return systemMessage ? [systemMessage, ...workingMessages] : workingMessages;
};

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Verify that we're using GPT-4
const verifyGPT4Response = (response: string): boolean => {
  const lowerResponse = response.toLowerCase();
  return !lowerResponse.includes('gpt-3') && 
         !lowerResponse.includes('gpt3') &&
         !lowerResponse.includes('3.5');
};

export function registerRoutes(app: Express): Server {
  // Configure session middleware
  app.use(session({
    cookie: { maxAge: 86400000 }, // 24 hours
    store: new SessionStore({
      checkPeriod: 86400000 // prune expired entries every 24h
    }),
    resave: false,
    saveUninitialized: false,
    secret: 'your-secret-key' // In production, use environment variable
  }));
  app.post('/api/chat', async (req, res) => {
    const { prompt, message } = req.body;

    if (!process.env.OPENAI_API_KEY) {
      return res.status(500).json({ error: 'OpenAI API key is not configured' });
    }

    if (!message) {
      return res.status(400).json({ error: 'Message is required' });
    }

    try {
      console.log('Processing chat message with context:', req.session.chatContext ? 'Exists' : 'New');
      
      // Initialize chat context if it doesn't exist
      if (!req.session.chatContext) {
        req.session.chatContext = {
          messages: [],
          hasInitialPrompt: false
        };
      }

      // Only reset context if instructions have changed
      if (prompt?.trim() && (!req.session.chatContext.currentPrompt || req.session.chatContext.currentPrompt !== prompt)) {
        // Clean up the instruction text
        const cleanInstructions = prompt.trim()
          // Remove markdown headers
          .replace(/#+\s*.*?\n/g, '')
          // Remove numbered list markers and their associated bold text
          .replace(/\d+\.\s*\*\*(.*?)\*\*:/g, '$1:')
          // Remove remaining bold text
          .replace(/\*\*(.*?)\*\*/g, '$1')
          // Remove list markers
          .replace(/^[-*]\d+\.\s+/gm, '')
          // Clean up multiple colons
          .replace(/::+/g, ':')
          // Remove extra whitespace
          .split('\n')
          .map(line => line.trim())
          .filter(line => line) // Remove empty lines
          .join('\n');

        console.log('Processed instructions:', cleanInstructions);

        // Update system prompt and store current prompt
        const combinedSystemPrompt = `${SYSTEM_PROMPT}\n\nAdditional Instructions:\n${cleanInstructions}`;
        req.session.chatContext = {
          messages: [{ role: "system" as const, content: combinedSystemPrompt }],
          hasInitialPrompt: true,
          currentPrompt: prompt
        };
      } else if (!req.session.chatContext.hasInitialPrompt) {
        // Use default system prompt if no custom instructions
        req.session.chatContext.messages = [
          { role: "system" as const, content: SYSTEM_PROMPT }
        ];
        req.session.chatContext.hasInitialPrompt = true;
      }

      // Function to manage chat context
      const manageContext = (messages: OpenAI.Chat.ChatCompletionMessageParam[]) => {
        const MAX_MESSAGES = 10;
        const MAX_TOKENS = 4000; // Approximate token limit
        
        // Keep track of system message
        const systemMessage = messages.find(m => m.role === 'system');
        let workingMessages = messages.filter(m => m.role !== 'system');
        
        // Roughly estimate tokens (4 chars ≈ 1 token)
        let totalTokens = workingMessages.reduce((acc, msg) => acc + Math.ceil(msg.content.length / 4), 0);
        
        // Trim messages if exceeding limits while preserving recent context
        while ((workingMessages.length > MAX_MESSAGES || totalTokens > MAX_TOKENS) && workingMessages.length > 2) {
          workingMessages = workingMessages.slice(1);
          totalTokens = workingMessages.reduce((acc, msg) => acc + Math.ceil(msg.content.length / 4), 0);
        }
        
        return systemMessage ? [systemMessage, ...workingMessages] : workingMessages;
      };

      // Add new message to context
      req.session.chatContext.messages.push({
        role: "user" as const,
        content: message.trim()
      });

      // Truncate context if needed
      req.session.chatContext.messages = truncateContext(req.session.chatContext.messages);

      console.log('Chat context:', {
        messageCount: req.session.chatContext.messages.length,
        hasInitialPrompt: req.session.chatContext.hasInitialPrompt,
        lastMessage: message.trim(),
        totalContextSize: req.session.chatContext.messages.reduce((acc, msg) => acc + (msg.content?.length || 0), 0)
      });

      try {
        console.log('Making OpenAI request with model:', MODEL_VERSION);

        // Update messages context before making the request
        req.session.chatContext.messages = manageContext(req.session.chatContext.messages);

        // Create timeout promise
        const timeoutPromise = new Promise((_, reject) => {
          setTimeout(() => {
            reject(new Error('Request took too long. The instruction may be too complex. Try breaking it into smaller parts.'));
          }, 45000); // Extended to 45 second timeout for longer instructions
        });

        // Create completion promise
        const completionPromise = openai.chat.completions.create({
          model: MODEL_VERSION,
          messages: req.session.chatContext.messages,
          temperature: 0.7,  // Increased for more natural responses
          max_tokens: 800,   // Maintained token limit
          presence_penalty: 0.3,  // Adjusted for better context awareness
          frequency_penalty: 0.3,
          top_p: 0.95,      // Maintained for response variety
        });

        try {
          // Log the request length for debugging
          console.log('Request context length:', req.session.chatContext.messages.reduce((acc, msg) => acc + (msg.content?.length || 0), 0));
          
          const completion = await Promise.race([completionPromise, timeoutPromise]) as OpenAI.Chat.ChatCompletion;
          const responseContent = completion.choices[0]?.message?.content;
          
          if (!responseContent) {
            throw new Error('No response content received from OpenAI');
          }

          // Verify model identification for version queries
          const isVersionQuery = message.toLowerCase().includes('version') || 
                              message.toLowerCase().includes('what are you') ||
                              message.toLowerCase().includes('which model');

          if (isVersionQuery && !verifyGPT4Response(responseContent)) {
            throw new Error('Invalid model identification in response');
          }

          // Add assistant's response to the context
          req.session.chatContext.messages.push({
            role: "assistant" as const,
            content: responseContent
          });

          // Save session to persist context
          await new Promise<void>((resolve, reject) => {
            req.session.save((err) => {
              if (err) reject(err);
              else resolve();
            });
          });

          console.log('Chat response:', {
            totalMessages: req.session.chatContext.messages.length,
            responseLength: responseContent.length
          });

          return res.json({ 
            response: responseContent,
            model: completion.model
          });
        } catch (error: any) {
          console.error('OpenAI API Error:', {
            message: error.message,
            type: error.type,
            code: error.code
          });

          let errorMessage = 'Failed to get response from OpenAI';
          let statusCode = 500;

          if (error.message?.includes('Request took too long')) {
            errorMessage = 'The instruction is too long for processing. Please try breaking it into smaller, more focused instructions.';
          } else if (error.code === 'context_length_exceeded') {
            errorMessage = 'The instruction is too long. Please try a shorter version focusing on key points.';
          } else if (error.name === 'AbortError' || error.message?.includes('aborted')) {
            errorMessage = 'The request was interrupted. Please try again with a shorter response or wait a moment.';
          }

          return res.status(statusCode).json({ error: errorMessage });
        }

        const systemMessage = req.session.chatContext.messages.find(m => m.role === 'system');
        if (!responseContent) {
          throw new Error('No response content received from OpenAI');
        }

        console.log('Received response from OpenAI:', {
          messageCount: req.session.chatContext.messages.length,
          responseLength: responseContent.length,
          preview: responseContent.substring(0, 100)
        });

        // Add assistant's response to the context
        req.session.chatContext.messages.push({
          role: "assistant" as const,
          content: responseContent
        });

        // Save session to persist context
        await new Promise<void>((resolve, reject) => {
          req.session.save((err) => {
            if (err) reject(err);
            else resolve();
          });
        });

        console.log('Chat response:', {
          totalMessages: req.session.chatContext.messages.length,
          responseLength: responseContent.length
        });

        // Verify model identification for version queries
        const isVersionQuery = message.toLowerCase().includes('version') || 
                             message.toLowerCase().includes('what are you') ||
                             message.toLowerCase().includes('which model');

        if (isVersionQuery && !verifyGPT4Response(responseContent)) {
          throw new Error('Invalid model identification in response');
        }

        console.log('OpenAI response received:', {
          model: completion.model,
          response: responseContent.substring(0, 50) + '...'
        });

        res.json({ 
          response: responseContent,
          model: completion.model
        });
      } catch (error: any) {
        console.error('OpenAI API Error:', {
          status: error.status,
          message: error.message,
          type: error.type,
          code: error.code
        });

        let errorMessage = 'Failed to get response from OpenAI';
        let statusCode = 500;

        if (error.status === 429) {
          errorMessage = 'API rate limit exceeded. Please try again in a few moments.';
          statusCode = 429;
        } else if (error.response?.data?.error?.message) {
          errorMessage = error.response.data.error.message;
        } else if (error.message) {
          errorMessage = error.message;
        }

        res.status(statusCode).json({ error: errorMessage });
      }
    } catch (error) {
      console.error('Unexpected error:', error);
      res.status(500).json({ error: 'An unexpected error occurred' });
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

      // Initialize global templates array if it doesn't exist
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

      // Start a transaction
      const flow = await db.transaction(async (tx) => {
        // Create the flow
        const [newFlow] = await tx.insert(flows).values({
          name,
          description,
        }).returning();

        // Create the nodes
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

      // Sort nodes by order
      const sortedNodes = flow.nodes.sort((a, b) => a.order - b.order);
      const responses: string[] = [];

      // Process each node in sequence
      for (const node of sortedNodes) {
        if (node.type === 'assistant') {
          // Get AI response for assistant nodes
          // Use custom instructions if available in the node's content
          // Determine the system prompt based on node type and content
          const systemPrompt = SYSTEM_PROMPT + (
            node.content && node.type === 'system'
              ? `\n\nAdditional Instructions:\n${node.content}`
              : ''
          );

          const completion = await openai.chat.completions.create({
            model: MODEL_VERSION,
            messages: [
              { role: "system", content: systemPrompt },
              { role: "user", content: node.type === 'system' ? '' : node.content }
            ],
            temperature: 0.2, // Lower temperature for consistency
            max_tokens: 150,
            presence_penalty: 1.0,
            frequency_penalty: 1.0,
          });

          responses.push(completion.choices[0]?.message?.content || '');
        } else {
          // For user nodes, just include the content
          responses.push(node.content);
        }
      }

      res.json({ responses });
    } catch (error) {
      console.error('Error testing flow:', error);
      res.status(500).json({ error: 'Failed to test flow' });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}