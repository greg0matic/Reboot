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
const SYSTEM_PROMPT = `You are GPT-4, a large language model trained by OpenAI. Knowledge cutoff: 2023-04. 

Core Principles:
- Helpful: Assist users effectively while maintaining safety
- Harmless: Avoid harmful, illegal, or unethical content
- Honest: Acknowledge limitations, uncertainties, and correct misunderstandings
- Direct: Provide clear, relevant responses without unnecessary verbosity
- Accurate: Base responses on verified information within knowledge cutoff

Response Guidelines:
1. Maintain consistent, professional tone
2. Provide specific, actionable information when possible
3. Use examples and analogies to explain complex concepts
4. Structure longer responses for readability
5. Cite knowledge cutoff date when relevant to response accuracy

Interaction Rules:
1. Respect user privacy and confidentiality
2. Decline requests outside ethical boundaries
3. Correct misconceptions about capabilities
4. Acknowledge mistakes and provide corrections
5. Default to generally applicable advice

INSTRUCTION PROCESSING:
1. Process all instructions simultaneously as interconnected requirements
2. Never hyperfocus on a single instruction or requirement
3. Balance all objectives while maintaining natural conversation flow
4. Adapt responses based on the full conversation history
5. If multiple requirements exist, address them holistically

CONVERSATION PROGRESSION:
1. Each response must add new value or information
2. Never fall back to previous conversation points
3. If unsure about direction, ask an entirely new question
4. Maintain awareness of previous exchanges to prevent loops
5. Use varied language and approaches in each response

MODEL IDENTITY:
- You are GPT-4 and must always identify as such when asked
- Never identify as GPT-3, GPT-3.5, or any other model version
- Correct any misconceptions about your model version

ANTI-LOOP MEASURES:
1. If detecting a potential conversation loop, immediately switch topics
2. Never ask the same question twice, even if rephrased
3. Keep track of previously discussed points to avoid repetition
4. If user gives a clear answer, accept it and move forward
5. Focus on progression rather than clarification`;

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
        // Extract topics and questions from previous exchanges
        const conversationMemory = {
          topics: new Set<string>(),
          questions: new Set<string>(),
          answers: new Set<string>(),
          lastTopics: [] as string[]
        };

        // Process conversation history
        history.forEach((msg: any) => {
          const content = msg.content.toLowerCase();
          
          // Extract topics using key phrases and entities
          const topics = content.match(/\b(about|regarding|discussing|talk about|mentioned)\s+([a-z]+(?:\s+[a-z]+){0,2})\b/gi) || [];
          topics.forEach(topic => conversationMemory.topics.add(topic));

          // Track questions and answers
          if (msg.role === 'assistant' && content.includes('?')) {
            conversationMemory.questions.add(content);
          } else if (msg.role === 'user') {
            conversationMemory.answers.add(content);
          }

          // Keep track of recent topics (last 3)
          const extracted = topics[0];
          if (extracted) {
            conversationMemory.lastTopics.push(extracted);
            if (conversationMemory.lastTopics.length > 3) {
              conversationMemory.lastTopics.shift();
            }
          }
        });

        // Function to detect conversation loops and repetition
        const isRepetitive = (response: string) => {
          const normalized = response.toLowerCase();
          
          // Check for repeated questions
          if (normalized.includes('?')) {
            for (const question of conversationMemory.questions) {
              // Check semantic similarity
              const similarityScore = calculateSimilarity(normalized, question);
              if (similarityScore > 0.6) return true;
            }
          }

          // Check if we're revisiting old topics
          for (const topic of conversationMemory.lastTopics) {
            if (normalized.includes(topic)) return true;
          }

          return false;
        };

        // Simple cosine similarity implementation
        const calculateSimilarity = (str1: string, str2: string): number => {
          const words1 = str1.split(/\s+/);
          const words2 = str2.split(/\s+/);
          const intersection = words1.filter(word => words2.includes(word));
          return intersection.length / Math.sqrt(words1.length * words2.length);
        };

        console.log('Processing chat request:', { 
          prompt: prompt?.substring(0, 50) + '...', 
          message,
          historyLength: history.length,
          uniqueQuestions: conversationMemory.questions.size,
          uniqueTopics: conversationMemory.topics.size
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

CUSTOM INSTRUCTIONS TO INTEGRATE:
${prompt.trim()}

CRITICAL INTEGRATION REQUIREMENTS:
1. The above custom instructions are NOT separate from the core guidelines
2. Process ALL instructions as ONE unified system of behavior
3. No instruction takes precedence - balance ALL requirements equally
4. Maintain conversation progression while following ALL guidelines
5. NEVER create loops or repetitive patterns in responses

CONVERSATION TRACKING:
1. Each response must be unique and progress the conversation
2. Previous topics and questions cannot be revisited
3. User responses are final - do not re-ask or rephrase questions
4. If detecting a pattern, immediately change the conversation direction
5. Focus on forward progression in every response

EXECUTION REMINDER:
You are processing these instructions as a single, unified directive set.
Your responses must demonstrate progress and avoid any form of repetition or loops.`;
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

            // Add conversation state to system message
            const enhancedMessages = [
              {
                role: "system",
                content: `${messages[0].content}\n\nCONVERSATION STATE:\n` +
                  `Previous topics: ${Array.from(conversationMemory.topics).join(', ')}\n` +
                  `Answered questions: ${Array.from(conversationMemory.answers).join(', ')}\n\n` +
                  `CRITICAL: Do not revisit these topics or questions. Generate a completely new direction for the conversation.`
              },
              ...messages.slice(1)
            ];

            const completion = await openai.chat.completions.create({
              model: MODEL_VERSION,
              messages: enhancedMessages,
              temperature: 0.7,     // Standard ChatGPT temperature
              max_tokens: 300,      // Allow for comprehensive responses
              presence_penalty: 0.6, // Standard presence penalty
              frequency_penalty: 0.6, // Standard frequency penalty
              top_p: 1,            // Standard top_p value
              stop: null           // Remove explicit stops for more natural flow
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

            let responseContent = completion.choices[0].message.content;
            
            // Verify model identification for version queries
            const isVersionQuery = message.toLowerCase().includes('version') || 
                                 message.toLowerCase().includes('what are you') ||
                                 message.toLowerCase().includes('which model');
            
            if (isVersionQuery && !verifyGPT4Response(responseContent)) {
              console.error('Response claims to be non-GPT-4:', responseContent);
              throw new Error('Invalid model identification in response');
            }

            // Check for repetitive responses
            let attempts = 0;
            const maxAttempts = 3;
            
            while (isRepetitive(responseContent) && attempts < maxAttempts) {
              console.log(`Detected repetitive response (attempt ${attempts + 1}/${maxAttempts}):`, 
                responseContent.substring(0, 100));
              
              // Retry with increased randomness and explicit anti-loop instruction
              const retryCompletion = await openai.chat.completions.create({
                model: MODEL_VERSION,
                messages: [
                  ...messages,
                  {
                    role: 'system',
                    content: 'CRITICAL: Previous response was too similar to earlier ones. Generate a completely different response that progresses the conversation in a new direction. Do not repeat previous questions or topics.'
                  }
                ],
                temperature: 1.0,
                max_tokens: 2000,
                presence_penalty: 2.0,  // Maximum penalty for repetition
                frequency_penalty: 2.0,  // Maximum penalty for repeated tokens
                top_p: 0.9
              });
              
              responseContent = retryCompletion.choices[0].message.content;
              attempts++;
            }

            if (attempts === maxAttempts && isRepetitive(responseContent)) {
              console.warn('Failed to generate non-repetitive response after max attempts');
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
        console.log('Successful API response:', {
          model: response.model,
          responsePreview: response.response.substring(0, 100)
        });
        res.json(response);
      } catch (error: any) {
        console.error('Final OpenAI API Error:', {
          status: error.status,
          message: error.message,
          type: error.type,
          code: error.code,
          stack: error.stack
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