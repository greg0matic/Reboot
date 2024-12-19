import type { Express } from "express";
import { createServer, type Server } from "http";
import OpenAI from "openai";
import { defaultTemplates, type PromptTemplate } from "../client/src/lib/defaultTemplates";

// Add type declaration for global customTemplates
declare global {
  var customTemplates: PromptTemplate[];
}

// Initialize OpenAI client
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export function registerRoutes(app: Express): Server {
  app.post('/api/chat', async (req, res) => {
    const { prompt, message } = req.body;
    
    if (!process.env.OPENAI_API_KEY) {
      return res.status(500).json({ error: 'OpenAI API key is not configured' });
    }

    if (!message) {
      return res.status(400).json({ error: 'Message is required' });
    }

    try {
      console.log('Processing chat request:', { prompt: prompt?.substring(0, 50) + '...', message });
      
      // Prepare the messages array with system prompt and user message
      const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [
        { role: "system", content: prompt || "You are a helpful AI assistant." },
        { role: "user", content: message }
      ];

      // Function to handle API call with retry
      const makeOpenAIRequest = async (retryCount = 0) => {
        try {
          const completion = await openai.chat.completions.create({
            model: "gpt-3.5-turbo",
            messages: messages as OpenAI.Chat.ChatCompletionMessageParam[],
            temperature: 0.7,
            max_tokens: 1000,
          });

          const response = {
            response: completion.choices[0]?.message?.content || 'No response generated'
          };
          
          console.log('OpenAI response received:', { response: response.response.substring(0, 50) + '...' });
          return response;
        } catch (error: any) {
          console.error('OpenAI API Error:', error);
          
          // Handle rate limiting
          if (error.status === 429 && retryCount < 2) {
            const delay = (retryCount + 1) * 1000; // Exponential backoff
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
      
      if (!name || !description || !content) {
        return res.status(400).json({ error: 'Name, description, and content are required' });
      }
      
      const template = {
        id: Date.now().toString(),
        name,
        description,
        content
      };
      
      // For now, we'll store templates in memory
      // In a real app, this would be stored in a database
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

  const httpServer = createServer(app);
  return httpServer;
}
