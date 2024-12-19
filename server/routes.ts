import type { Express } from "express";
import { createServer, type Server } from "http";
import OpenAI from "openai";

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

      // Make the API call to OpenAI
      const completion = await openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: messages as OpenAI.Chat.ChatCompletionMessageParam[],
        temperature: 0.7,
        max_tokens: 1000,
      });

      // Extract and send the response
      const response = {
        response: completion.choices[0]?.message?.content || 'No response generated'
      };
      
      console.log('OpenAI response received:', { response: response.response.substring(0, 50) + '...' });
      res.json(response);
    } catch (error: any) {
      console.error('OpenAI API Error:', error);
      const errorMessage = error.response?.data?.error?.message || error.message || 'Failed to get response from OpenAI';
      res.status(500).json({ error: errorMessage });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
