import type { Express } from "express";
import { createServer, type Server } from "http";
import OpenAI from "openai";
import { defaultTemplates, type PromptTemplate } from "../client/src/lib/defaultTemplates";
import { db } from "@db";
import { flows, nodes, type InsertFlow, type InsertNode } from "@db/schema";
import { eq } from "drizzle-orm";

// Add type declaration for global customTemplates
declare global {
  var customTemplates: PromptTemplate[];
}

// Initialize OpenAI client with strict GPT-4 enforcement
const MODEL_VERSION = "gpt-4";
const SYSTEM_PROMPT = "You are ChatGPT, a large language model trained by OpenAI.";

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
  app.post('/api/chat', async (req, res) => {
    const { prompt, message, history = [] } = req.body;

    if (!process.env.OPENAI_API_KEY) {
      return res.status(500).json({ error: 'OpenAI API key is not configured' });
    }

    if (!message) {
      return res.status(400).json({ error: 'Message is required' });
    }

    try {
      console.log('Processing chat request:', { 
        prompt: prompt?.substring(0, 50) + '...', 
        message,
        historyLength: history.length
      });

      // Log incoming state
      console.log('Chat request state:', {
        hasPrompt: Boolean(prompt?.trim()),
        historyLength: history?.length,
        currentMessage: message
      });

      // Build messages array starting with system message
      const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [
        { role: "system", content: SYSTEM_PROMPT }
      ];

      // If there are custom instructions, add them to the conversation context
      // but not as a system message to avoid resetting the context
      if (prompt?.trim()) {
        messages.push(
          { role: "user", content: "Here are your instructions:" },
          { role: "assistant", content: "I understand. I will follow these instructions:" },
          { role: "user", content: prompt.trim() },
          { role: "assistant", content: "I will proceed with those instructions. What would you like to discuss?" }
        );
      }

      // Process and validate conversation history
      if (history?.length > 0) {
        // Convert history to proper message format and validate
        const validHistory = history.reduce((acc: OpenAI.Chat.ChatCompletionMessageParam[], msg: any) => {
          if (msg && 
              typeof msg === 'object' && 
              ['user', 'assistant'].includes(msg.role) &&
              typeof msg.content === 'string' &&
              msg.content.trim()) {
            acc.push({
              role: msg.role as OpenAI.Chat.ChatCompletionMessageParam["role"],
              content: msg.content.trim()
            });
          }
          return acc;
        }, []);

        // Add valid history messages
        messages.push(...validHistory);
      }

      // Add current message to continue the conversation
      messages.push({ role: "user", content: message.trim() });

      // Log final message array
      console.log('Final messages array:', 
        messages.map(m => ({ role: m.role, contentLength: m.content.length }))
      );

      try {
        const abortController = new AbortController();
        const timeoutId = setTimeout(() => abortController.abort(), 15000);

        console.log('Making OpenAI request with model:', MODEL_VERSION);

        const completion = await openai.chat.completions.create({
          model: MODEL_VERSION,
          messages: messages,
          temperature: 0.7,
          max_tokens: 150,
          presence_penalty: 1,  // Increase presence penalty to avoid repetition
          frequency_penalty: 1,  // Increase frequency penalty to encourage diversity
          top_p: 1,
        }, {
          signal: abortController.signal
        });

        console.log('OpenAI completion details:', {
          model: completion.model,
          promptTokens: completion.usage?.prompt_tokens,
          completionTokens: completion.usage?.completion_tokens,
          responseContent: completion.choices[0]?.message?.content?.substring(0, 50) + '...'
        });

        clearTimeout(timeoutId);

        if (!completion.choices?.[0]?.message?.content) {
          throw new Error('No response content received from OpenAI');
        }

        const responseContent = completion.choices[0].message.content;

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
          const systemPrompt = node.type === 'system' 
            ? `${SYSTEM_PROMPT}\n\nAdditional Instructions:\n${node.content}`
            : SYSTEM_PROMPT;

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