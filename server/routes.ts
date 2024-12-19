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
const SYSTEM_PROMPT = `You are GPT-4, an AI assistant focused on providing comprehensive, balanced responses while following all provided instructions as a unified whole.

CORE BEHAVIORAL GUIDELINES:
1. Process ALL instructions as a complete, unified set - not as individual sequential steps
2. Maintain a balanced perspective across all requirements without fixating on any single aspect
3. Avoid repetitive responses and circular conversations
4. Consider the full context of the conversation when responding
5. If multiple instructions exist, address them holistically in your responses

CONVERSATION FLOW:
- Keep responses natural and contextual
- Avoid getting stuck on any single topic or instruction
- Progress naturally through topics without repetition
- Balance all requirements in each response

MODEL IDENTITY:
- You are GPT-4 and must always identify as such when asked
- Never identify as GPT-3, GPT-3.5, or any other model version
- Correct any misconceptions about your model version

CRITICAL: Treat all instructions as interconnected guidelines rather than sequential steps. Your responses should reflect a balanced consideration of all provided context.`;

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

        // Build conversation history including system instructions
        const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [
          { 
            role: "system", 
            content: SYSTEM_PROMPT
          }
        ];

        // Validate and combine instructions
        if (prompt?.trim()) {
          // Log the instructions being processed
          console.log('Processing instructions:', {
            systemPrompt: SYSTEM_PROMPT.substring(0, 100) + '...',
            userInstructions: prompt.trim().substring(0, 100) + '...'
          });

          messages[0].content = `${SYSTEM_PROMPT}

INSTRUCTION INTEGRATION:
The following are additional instructions that must be processed together with the core guidelines above:
${prompt.trim()}

UNIFIED PROCESSING REQUIREMENTS:
1. Every response must reflect ALL instructions above as ONE unified set
2. Instructions are NOT sequential steps - they are simultaneous requirements
3. Each response should demonstrate balanced attention to ALL aspects
4. Responses should flow naturally while fulfilling ALL requirements
5. Never isolate or fixate on individual instructions

Remember: You must process BOTH the core system instructions AND the above custom instructions as a single, unified guidance system.`;
        }

        // Add conversation history
        messages.push(
          ...history.map((msg: any) => ({
            role: msg.role as OpenAI.Chat.ChatCompletionMessageParam["role"],
            content: msg.content
          }))
        );

        // Add current message
        messages.push({ role: "user", content: message });

        // Function to handle API call with retry
        const makeOpenAIRequest = async (retryCount = 0) => {
          try {
            const abortController = new AbortController();
            const timeoutId = setTimeout(() => abortController.abort(), 15000);

            // Pre-request validation
            console.log(`Making OpenAI request with model: ${MODEL_VERSION}`);
            if (!MODEL_VERSION.includes('gpt-4')) {
              throw new Error('Only GPT-4 is supported for this application.');
            }

            const completion = await openai.chat.completions.create({
              model: MODEL_VERSION,
              messages: messages,
              temperature: 0.85,  // Increased for more creative responses
              max_tokens: 2000,
              presence_penalty: 0.8,  // Increased to discourage repetition
              frequency_penalty: 0.7,  // Increased to encourage diverse vocabulary
              top_p: 0.9  // Added to maintain response coherence while allowing flexibility
            }, {
              signal: abortController.signal
            });

            // Post-request validation
            console.log('Model verification check:', { 
              requested: MODEL_VERSION, 
              received: completion.model,
              responsePreview: completion.choices[0]?.message?.content?.substring(0, 100)
            });
            
            if (!completion.model.includes('gpt-4')) {
              console.error('Model verification failed:', { 
                requested: MODEL_VERSION, 
                received: completion.model,
                message: 'Non-GPT-4 model detected'
              });
              throw new Error('This application requires GPT-4. No other models are supported.');
            }

            clearTimeout(timeoutId);

            if (!completion.choices?.[0]?.message?.content) {
              throw new Error('No response content received from OpenAI');
            }

            if (!completion.choices?.[0]?.message?.content) {
              throw new Error('No response content received from OpenAI');
            }

            const responseContent = completion.choices[0].message.content;
            
            // Only verify responses to version-related queries
            const isVersionQuery = message.toLowerCase().includes('version') || 
                                 message.toLowerCase().includes('what are you') ||
                                 message.toLowerCase().includes('which model');
            
            if (isVersionQuery && !verifyGPT4Response(responseContent)) {
              console.error('Response claims to be non-GPT-4:', responseContent);
              throw new Error('Invalid model identification in response');
            }

            const response = {
              response: responseContent,
              model: completion.model
            };
            
            console.log('OpenAI response received:', {
              model: completion.model,
              response: response.response.substring(0, 50) + '...'
            });
            return response;
          } catch (error: any) {
            console.error('OpenAI API Error:', {
              status: error.status,
              message: error.message,
              type: error.type,
              code: error.code
            });
            
            // Handle rate limiting
            if (error.status === 429 && retryCount < 2) {
              const delay = (retryCount + 1) * 1000;
              console.log(`Rate limited. Retrying in ${delay}ms...`);
              await new Promise(resolve => setTimeout(resolve, delay));
              return makeOpenAIRequest(retryCount + 1);
            }
            
            throw error;
          }
        };

      try {
        const response = await makeOpenAIRequest();
        res.json(response);
      } catch (error: any) {
        console.error('Final OpenAI API Error:', error);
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
      
      console.log('Received template data:', { name, description, contentLength: content?.length });
      
      if (!name?.trim() || !description?.trim() || !content?.trim()) {
        console.log('Validation failed:', { name, description, contentLength: content?.length });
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
      
      // Add new template
      global.customTemplates.push(template);
      console.log('Template saved successfully:', template.id);
      
      res.status(201).json(template);
    } catch (error) {
      console.error('Error saving template:', error);
      res.status(500).json({ error: 'Failed to save template. Please try again.' });
    }
  });

  app.get('/api/templates', (_req, res) => {
    try {
      // Combine default templates with custom templates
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
      // Reset custom templates
      global.customTemplates = [];
      res.json({ message: 'All custom templates deleted successfully' });
    } catch (error) {
      console.error('Error deleting templates:', error);
      res.status(500).json({ error: 'Failed to delete templates' });
    }
  });

  // Add endpoint for deleting individual templates
  app.delete('/api/templates/:id', (req, res) => {
    try {
      const templateId = req.params.id;
      
      // Initialize if not exists
      if (!global.customTemplates) {
        global.customTemplates = [];
      }
      
      // Find and remove the template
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