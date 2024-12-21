import type { Express } from "express";
import { createServer, type Server } from "http";
import { OpenAI } from "openai";
import session from "express-session";
import { defaultTemplates, type PromptTemplate } from "../client/src/lib/defaultTemplates";
import { contextMiddleware, updatePrompt } from "./middleware/contextMiddleware";
import MemoryStore from "memorystore";

const SessionStore = MemoryStore(session);

// Add type declarations for global customTemplates
declare global {
  var customTemplates: PromptTemplate[];
}

// Initialize OpenAI client and constants
let openaiClient: OpenAI | null = null;

function getOpenAIClient() {
  if (!openaiClient) {
    if (!process.env.OPENAI_API_KEY) {
      throw new Error('OpenAI API key is not configured');
    }
    openaiClient = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
      timeout: 60000,
      maxRetries: 2
    });
  }
  return openaiClient;
}

// Initialize OpenAI client with strict GPT-4 enforcement
const MODEL_VERSION = "gpt-4";

// Test OpenAI connection and API key validity
async function testOpenAIConnection() {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error('OpenAI API key is missing');
  }

  console.log('Testing OpenAI API connection...');
  try {
    const client = getOpenAIClient();
    const testResponse = await client.chat.completions.create({
      model: MODEL_VERSION,
      messages: [{
        role: 'user',
        content: 'Test connection'
      }],
      max_tokens: 5
    });
    return {
      success: true,
      model: testResponse.model,
      message: 'Connection successful'
    };
  } catch (error: any) {
    console.error('OpenAI connection test failed:', {
      error: error.message,
      type: error.type,
      status: error.status
    });
    return {
      success: false,
      error: error.message,
      type: error.type,
      status: error.status
    };
  }
}

const SYSTEM_PROMPT = `You are a helpful AI assistant. Your responses must be formatted exactly as shown in this example:

1. Write your main message text
2. Add TWO newlines
3. Then add these exact markers:

---OPTIONS START---
{
  "bubbles": [
    {
      "text": "First option",
      "value": "first_option",
      "style": "default"
    },
    {
      "text": "Second option",
      "value": "second_option",
      "style": "default"
    }
  ]
}
---OPTIONS END---`;

function formatInstructions(rawPrompt: string): string {
  let instructions = rawPrompt;
  try {
    const parsed = JSON.parse(rawPrompt);
    if (typeof parsed === 'object') {
      const extractContent = (obj: any): string => {
        if (typeof obj === 'string') return obj;
        if (Array.isArray(obj)) return obj.map(extractContent).join('\n');
        if (typeof obj === 'object') {
          return Object.values(obj).map(val => extractContent(val)).join('\n');
        }
        return String(obj);
      };
      instructions = extractContent(parsed);
    }
  } catch {
    // Use prompt as-is if not JSON
  }

  return instructions
    .trim()
    .replace(/#+\s*.*?\n/g, '')
    .replace(/\d+\.\s*\*\*(.*?)\*\*:/g, '$1:')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/^[-*]\d+\.\s+/gm, '')
    .replace(/::+/g, ':')
    .split('\n')
    .map(line => line.trim())
    .filter(line => line)
    .join('\n');
}

function createSystemPrompt(instructions?: string): string {
  const basePrompt = `${SYSTEM_PROMPT}

YOU MUST FOLLOW THESE FORMATTING RULES EXACTLY OR THE APPLICATION WILL BREAK:

1. Write your message in plain text only
2. NEVER use markdown, bullet points, or any special formatting
3. Add TWO newlines after your message
4. Then add these EXACT markers with this EXACT JSON structure:

---OPTIONS START---
{
  "bubbles": [
    {
      "text": "First option text here",
      "value": "first_option",
      "style": "default"
    },
    {
      "text": "Second option text here",
      "value": "second_option",
      "style": "default"
    }
  ]
}
---OPTIONS END---

❗️CRITICAL RULES❗️
- You MUST output the exact format above, including markers and JSON structure
- The JSON part MUST be valid and properly formatted
- ALWAYS include exactly this structure: {"bubbles": [{"text": "", "value": "", "style": "default"}]}
- NO bullet points, NO markdown, NO special formatting
- Include 2-4 options in every response
- ONLY return response in this format, no explanations or deviations

Example correct response:
Welcome! I'm here to help.

---OPTIONS START---
{
  "bubbles": [
    {
      "text": "Tell me more",
      "value": "tell_me_more",
      "style": "default"
    },
    {
      "text": "I need help",
      "value": "need_help",
      "style": "default"
    }
  ]
}
---OPTIONS END---`;

  if (!instructions?.trim()) {
    return basePrompt;
  }

  return `${basePrompt}\n\nAdditional Instructions:\n${formatInstructions(instructions)}\n\nCRITICAL: These instructions MUST be followed for ALL responses in this conversation. Maintain context and be consistent.`;
}

function truncateContext(messages: OpenAI.Chat.ChatCompletionMessageParam[], currentPrompt: string): OpenAI.Chat.ChatCompletionMessageParam[] {
  const MAX_MESSAGES = 30;
  const MAX_TOKENS = 7000;

  const nonSystemMessages = messages.filter(m => m.role !== 'system');
  const recentMessages = nonSystemMessages.slice(-8);
  let olderMessages = nonSystemMessages.slice(0, -8);

  const estimateTokens = (msg: string) => Math.ceil(msg.length / 4);
  let totalTokens = olderMessages.reduce((acc, msg) => 
    acc + estimateTokens(typeof msg.content === 'string' ? msg.content : ''), 0
  );

  while (totalTokens > MAX_TOKENS && olderMessages.length > 0) {
    olderMessages = olderMessages.slice(1);
    totalTokens = olderMessages.reduce((acc, msg) => 
      acc + estimateTokens(typeof msg.content === 'string' ? msg.content : ''), 0
    );
  }

  const systemMessage: OpenAI.Chat.ChatCompletionSystemMessageParam = {
    role: 'system',
    content: createSystemPrompt(currentPrompt)
  };

  return [
    systemMessage,
    ...olderMessages,
    ...recentMessages
  ].slice(0, MAX_MESSAGES);
}

function timeoutPromise(): Promise<never> {
  return new Promise((_, reject) => {
    setTimeout(() => {
      reject(new Error('Request took too long. Please try again.'));
    }, 30000);
  });
}

export function registerRoutes(app: Express): Server {
  const memoryStore = new SessionStore({
    checkPeriod: 24 * 60 * 60 * 1000, // Prune expired entries every 24h
    ttl: 24 * 60 * 60 * 1000, // Session TTL (24h)
    noPromise: true, // Disable promise interface for better error handling
    stale: true, // Keep stale sessions
    touchAfter: 0, // Touch session on every request
    retry: {
      retries: 3,
      minTimeout: 100,
      maxTimeout: 1000,
    }
  });

  memoryStore.on('error', function(error) {
    console.error('Session store error:', error);
  });

  // Test OpenAI connection endpoint
  app.get('/api/test-openai', async (_req, res) => {
    try {
      const result = await testOpenAIConnection();
      if (result.success) {
        res.json({ status: 'ok', ...result });
      } else {
        res.status(503).json({ 
          status: 'error', 
          message: 'Failed to connect to OpenAI',
          details: result
        });
      }
    } catch (error: any) {
      console.error('OpenAI test endpoint error:', error);
      res.status(503).json({ 
        status: 'error',
        message: error.message,
        type: error.type
      });
    }
  });

  const sessionMiddleware = session({
    store: memoryStore,
    secret: process.env.SESSION_SECRET || 'your-secret-key',
    name: 'sessionId',
    cookie: { 
      maxAge: 365 * 24 * 60 * 60 * 1000, // 1 year
      secure: false, // Allow non-HTTPS for development
      httpOnly: true,
      sameSite: 'lax',
      path: '/'
    },
    resave: true, // Always save session
    saveUninitialized: true, // Create session immediately
    rolling: true, // Refresh cookie expiry on each response
    proxy: true // Trust proxy
  });

  // Error handler for session store
  memoryStore.on('error', (error) => {
    console.error('Session store error:', error);
  });

  // Log session store events for debugging
  memoryStore.on('set', function(sid) {
    console.log('Session set:', sid);
  });
  
  memoryStore.on('get', function(sid) {
    console.log('Session get:', sid);
  });
  
  memoryStore.on('destroy', function(sid) {
    console.log('Session destroy:', sid);
  });

  app.use(sessionMiddleware);
  app.use(contextMiddleware);

  // Session status check endpoint
  app.get('/api/session/status', (req, res) => {
    try {
      if (!req.session) {
        console.error('No session object in request');
        return res.status(500).json({ 
          error: 'Session middleware failure',
          details: 'No session object found'
        });
      }

      const sessionStatus = {
        active: true,
        hasContext: !!req.session.chatContext,
        messageCount: req.session.chatContext?.messages?.length || 0,
        sessionID: req.sessionID,
        lastAccessed: req.session.cookie.lastAccessed,
        maxAge: req.session.cookie.maxAge,
        expires: req.session.cookie.expires
      };

      console.log('Session status:', sessionStatus);

      // Force session save after status check
      req.session.save((err) => {
        if (err) {
          console.error('Failed to save session after status check:', err);
          return res.status(500).json({ 
            error: 'Session save failure',
            details: err.message
          });
        }
        res.json(sessionStatus);
      });
    } catch (error: any) {
      console.error('Session status check failed:', {
        error: error.message,
        stack: error.stack,
        sessionID: req.sessionID
      });
      res.status(500).json({ 
        error: 'Failed to check session status',
        details: error.message
      });
    }
  });

  app.post('/api/chat', async (req, res) => {
    const { prompt, message } = req.body;

    if (!process.env.OPENAI_API_KEY) {
      console.error('OpenAI API key is missing');
      return res.status(503).json({ 
        error: 'OpenAI API key is not configured',
        message: 'Please check the API key configuration.'
      });
    }

    // Validate the API key format
    if (!process.env.OPENAI_API_KEY.startsWith('sk-') || process.env.OPENAI_API_KEY.length < 20) {
      console.error('Invalid OpenAI API key format');
      return res.status(503).json({ 
        error: 'Invalid OpenAI API key format',
        message: 'The API key appears to be malformed.'
      });
    }

    // Verify OpenAI API key with a test request
    try {
      console.log('Testing OpenAI API connection with key:', process.env.OPENAI_API_KEY ? 'Present' : 'Missing');
      console.log('OpenAI configuration:', {
        model: MODEL_VERSION,
        timeout: openai.timeout,
        maxRetries: openai.maxRetries,
        apiKeyLength: process.env.OPENAI_API_KEY?.length
      });
        
      const testResponse = await openai.chat.completions.create({
        model: MODEL_VERSION,
        messages: [{ role: 'user', content: 'test' }],
        max_tokens: 5,
        temperature: 0.7
      });
        
      console.log('OpenAI API test successful:', { 
        model: testResponse.model,
        object: testResponse.object,
        usage: testResponse.usage,
        created: testResponse.created,
        connectionTime: new Date().toISOString()
      });
    } catch (error: any) {
      console.error('OpenAI API test failed. Full error details:', {
        name: error.name,
        status: error.status,
        message: error.message,
        type: error.type,
        code: error.code,
        param: error.param,
        headers: error.response?.headers,
        data: error.response?.data,
      });
        
      if (error.response?.status === 429) {
        const rateLimitError = error.response.data?.error || {};
        console.error('Rate limit details:', {
          type: rateLimitError.type,
          code: rateLimitError.code,
          param: rateLimitError.param,
          message: rateLimitError.message
        });
          
        // Check if it's a quota issue
        const isQuotaError = rateLimitError.code === 'insufficient_quota' || 
                            rateLimitError.type === 'insufficient_quota' ||
                            error.message?.toLowerCase().includes('quota') ||
                            rateLimitError.message?.toLowerCase().includes('quota');
          
        if (isQuotaError) {
          console.error('API Quota exceeded. Details:', {
            organization: error.response.headers?.['openai-organization'],
            limit: error.response.headers?.['x-ratelimit-limit-requests'],
            remaining: error.response.headers?.['x-ratelimit-remaining-requests'],
            reset: error.response.headers?.['x-ratelimit-reset-requests']
          });
          return res.status(429).json({ 
            error: 'OpenAI API quota exceeded. Please check your usage limits.',
            quota_error: true
          });
        }
      }
      
      // Log full error details for debugging
      console.error('OpenAI API Error Details:', {
        status: error.status,
        statusText: error.response?.statusText,
        data: error.response?.data,
        headers: error.response?.headers,
        message: error.message
      });
      
      return res.status(503).json({ 
        error: 'Failed to connect to OpenAI API',
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }

    // Validate the API key format
    if (!process.env.OPENAI_API_KEY.startsWith('sk-') || process.env.OPENAI_API_KEY.length < 20) {
      console.error('Invalid OpenAI API key format');
      return res.status(503).json({ 
        error: 'Invalid OpenAI API key format',
        message: 'The API key appears to be malformed.'
      });
    }

    // Verify OpenAI API key with a test request
    try {
      console.log('Testing OpenAI API connection with key:', process.env.OPENAI_API_KEY ? 'Present' : 'Missing');
      console.log('OpenAI configuration:', {
        model: MODEL_VERSION,
        timeout: openai.timeout,
        maxRetries: openai.maxRetries,
        apiKeyLength: process.env.OPENAI_API_KEY?.length
      });
        
      const testResponse = await openai.chat.completions.create({
        model: MODEL_VERSION,
        messages: [{ role: 'user', content: 'test' }],
        max_tokens: 5,
        temperature: 0.7
      });
        
      console.log('OpenAI API test successful:', { 
        model: testResponse.model,
        object: testResponse.object,
        usage: testResponse.usage,
        created: testResponse.created,
        connectionTime: new Date().toISOString()
      });
    } catch (error: any) {
      console.error('OpenAI API test failed. Full error details:', {
        name: error.name,
        status: error.status,
        message: error.message,
        type: error.type,
        code: error.code,
        param: error.param,
        headers: error.response?.headers,
        data: error.response?.data,
      });
        
      if (error.response?.status === 429) {
        const rateLimitError = error.response.data?.error || {};
        console.error('Rate limit details:', {
          type: rateLimitError.type,
          code: rateLimitError.code,
          param: rateLimitError.param,
          message: rateLimitError.message
        });
          
        // Check if it's a quota issue
        const isQuotaError = rateLimitError.code === 'insufficient_quota' || 
                            rateLimitError.type === 'insufficient_quota' ||
                            error.message?.toLowerCase().includes('quota') ||
                            rateLimitError.message?.toLowerCase().includes('quota');
          
        if (isQuotaError) {
          console.error('API Quota exceeded. Details:', {
            organization: error.response.headers?.['openai-organization'],
            limit: error.response.headers?.['x-ratelimit-limit-requests'],
            remaining: error.response.headers?.['x-ratelimit-remaining-requests'],
            reset: error.response.headers?.['x-ratelimit-reset-requests']
          });
          return res.status(429).json({ 
            error: 'OpenAI API quota exceeded. Please check your usage limits.',
            quota_error: true
          });
        }
      }
      
      // Log full error details for debugging
      console.error('OpenAI API Error Details:', {
        status: error.status,
        statusText: error.response?.statusText,
        data: error.response?.data,
        headers: error.response?.headers,
        message: error.message
      });
      
      return res.status(503).json({ 
        error: 'Failed to connect to OpenAI API',
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }

    if (!message) {
      return res.status(400).json({ error: 'Message is required' });
    }
    
    // Initialize chat context if needed
    if (!req.session.chatContext) {
      req.session.chatContext = {
        messages: [],
        prompts: [],
        hasInitialPrompt: false
      };
    }

    try {
      const chatContext = req.session.chatContext;
      console.log('Chat request received:', {
        hasPrompt: !!prompt,
        promptLength: prompt?.length || 0,
        messageLength: message?.length || 0,
        currentMessages: chatContext.messages.length,
        activePrompts: chatContext.prompts,
        hasSystemMessage: chatContext.messages[0]?.role === 'system',
        systemMessageContent: chatContext.messages[0]?.content?.slice(0, 100) + '...',
        hasInitialPrompt: chatContext.hasInitialPrompt,
        lastTwoMessages: chatContext.messages.slice(-2)
      });

      // Ensure we have a valid system message
      if (!chatContext.messages[0] || chatContext.messages[0].role !== 'system') {
        console.log('Restoring system message from prompts');
        const combinedPrompt = chatContext.prompts.join('\n\nAdditional Instructions:\n');
        const systemMessage = { role: 'system' as const, content: createSystemPrompt(combinedPrompt) };
        chatContext.messages = [systemMessage, ...chatContext.messages];
      }

      try {
        // Update prompt if provided
        if (prompt) {
          updatePrompt(chatContext, prompt);
          console.log('Updated chat context:', {
            totalPrompts: chatContext.prompts.length,
            hasSystemMessage: chatContext.messages[0]?.role === 'system',
            systemMessageLength: chatContext.messages[0]?.content?.length
          });
        }

        // Add user message
        const userMessage = {
          role: 'user' as const,
          content: message.trim()
        };
        chatContext.messages.push(userMessage);

        // Validate message format
        if (!Array.isArray(chatContext.messages) || chatContext.messages.length === 0) {
          throw new Error('Invalid chat context format');
        }

        // Ensure system message exists
        const hasSystemMessage = chatContext.messages[0]?.role === 'system';
        if (!hasSystemMessage) {
          const defaultSystemMessage = { role: 'system', content: createSystemPrompt(prompt || undefined) };
          chatContext.messages.unshift(defaultSystemMessage);
        }

        console.log('Processing chat request:', {
          messageCount: chatContext.messages.length,
          hasSystemMessage: chatContext.messages[0]?.role === 'system',
          systemMessageLength: chatContext.messages[0]?.content?.length,
          messageTypes: chatContext.messages.map(m => m.role).join(',')
        });
      } catch (error) {
        console.error('Error processing chat context:', error);
        throw new Error('Failed to process chat context: ' + error.message);
      }

      // Setup request timeout
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 90000);

      try {
        // Validate OpenAI configuration and get current chat context
        if (!process.env.OPENAI_API_KEY) {
          console.error('OpenAI API key missing in environment');
          throw new Error('OpenAI API key is not configured');
        }

        // Get the current chat context
        const chatContext = req.session.chatContext;
        if (!chatContext || !chatContext.messages) {
          console.error('Chat context initialization failed');
          throw new Error('Chat context not properly initialized');
        }

        // Log detailed request information
        console.log('Preparing OpenAI request:', {
          apiKeyPresent: !!process.env.OPENAI_API_KEY,
          apiKeyLength: process.env.OPENAI_API_KEY?.length,
          model: MODEL_VERSION,
          messageCount: chatContext.messages.length,
          lastSystemPrompt: chatContext.messages[0]?.content?.slice(0, 100) + '...',
          messageTypes: chatContext.messages.map(m => m.role).join(','),
          temperature: 0.2,
          maxTokens: 1000,
          timestamp: new Date().toISOString()
        });

        // Validate system prompt presence and format
        const systemMessage = chatContext.messages[0];
        if (!systemMessage || systemMessage.role !== 'system') {
          console.error('System message missing or invalid');
          chatContext.messages.unshift({
            role: 'system',
            content: createSystemPrompt(prompt || undefined)
          });
          console.log('Added system message to context');
        }

        console.log('Initiating OpenAI API request...');
        const client = getOpenAIClient();
        const completion = await Promise.race([
          client.chat.completions.create({
            model: MODEL_VERSION,
            messages: [
              // Ensure system message is first
              ...chatContext.messages.filter(m => m.role === 'system'),
              // Then add all non-system messages
              ...chatContext.messages.filter(m => m.role !== 'system')
            ],
            temperature: 0.2,
            max_tokens: 1000,
            presence_penalty: 0.0,
            frequency_penalty: 0.0,
            top_p: 1.0,
          }, {
            signal: controller.signal
          }),
          timeoutPromise()
        ]);

        console.log('OpenAI API response received:', {
          model: completion.model,
          responseLength: completion.choices[0]?.message?.content?.length,
          finishReason: completion.choices[0]?.finish_reason,
          timestamp: new Date().toISOString()
        });

        clearTimeout(timeoutId);

        const responseContent = completion.choices[0]?.message?.content;
        if (!responseContent) {
          throw new Error('No response content received from OpenAI');
        }

        // Validate response format
        if (!responseContent.includes('---OPTIONS START---') || 
            !responseContent.includes('---OPTIONS END---')) {
          console.error('Invalid response format - missing markers:', responseContent);
          throw new Error('Response format invalid - regenerating');
        }

        // Extract and validate JSON
        const optionsMatch = responseContent.match(/---OPTIONS START---([\s\S]*?)---OPTIONS END---/);
        if (!optionsMatch) {
          console.error('Could not extract options section:', responseContent);
          throw new Error('Options format invalid - regenerating');
        }

        // Validate JSON structure
        try {
          const jsonMatch = optionsMatch[1].match(/\{[\s\S]*\}/);
          if (!jsonMatch) {
            throw new Error('No JSON object found in options');
          }
          const parsed = JSON.parse(jsonMatch[0]);
          if (!parsed.bubbles || !Array.isArray(parsed.bubbles) || 
              !parsed.bubbles.every(b => b.text && b.value && b.style)) {
            throw new Error('Invalid bubbles structure');
          }
        } catch (error) {
          console.error('JSON validation failed:', error, '\nResponse:', responseContent);
          throw new Error('Response JSON invalid - regenerating');
        }

        console.log('Raw OpenAI response:', {
          content: responseContent,
          hasOptionsStart: responseContent.includes('---OPTIONS START---'),
          hasOptionsEnd: responseContent.includes('---OPTIONS END---'),
          hasJsonBubbles: responseContent.includes('"bubbles":'),
          fullResponse: responseContent
        });

        // Add assistant response to context
        const assistantMessage: OpenAI.Chat.ChatCompletionAssistantMessageParam = {
          role: 'assistant',
          content: responseContent
        };
        req.session.chatContext.messages.push(assistantMessage);

        console.log('Chat completion successful:', {
          messageCount: req.session.chatContext.messages.length,
          responseLength: responseContent.length
        });

        return res.json({ 
          response: responseContent,
          model: completion.model
        });

      } catch (error: any) {
        clearTimeout(timeoutId);
        console.error('Chat error:', {
        name: error.name,
        message: error.message,
        code: error.code,
        stack: error.stack
      });

      let errorMessage = 'Failed to get response from OpenAI';
      let statusCode = 500;

      if (!process.env.OPENAI_API_KEY) {
        errorMessage = 'OpenAI API key is not configured';
        statusCode = 503;
      } else if (error.message?.includes('Request took too long')) {
        errorMessage = 'The request took too long. Please try a shorter message.';
        statusCode = 408;
      } else if (error.code === 'context_length_exceeded') {
        errorMessage = 'The conversation is too long. Please try starting a new one.';
        statusCode = 413;
      } else if (error.name === 'AbortError' || error.message?.includes('aborted')) {
        errorMessage = 'The request was interrupted. Please try again.';
        statusCode = 408;
      } else if (error.response?.status === 401) {
        errorMessage = 'Failed to authenticate with OpenAI API';
        statusCode = 503;
      }

      return res.status(statusCode).json({ 
        error: errorMessage,
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
      }

    } catch (error: any) {
      console.error('Chat error:', {
        name: error.name,
        message: error.message,
        code: error.code,
        stack: error.stack
      });

      let errorMessage = 'Failed to get response from OpenAI';
      let statusCode = 500;

      if (!process.env.OPENAI_API_KEY) {
        errorMessage = 'OpenAI API key is not configured';
        statusCode = 503;
      } else if (error.message?.includes('Request took too long')) {
        errorMessage = 'The request took too long. Please try a shorter message.';
        statusCode = 408;
      } else if (error.code === 'context_length_exceeded') {
        errorMessage = 'The conversation is too long. Please try starting a new one.';
        statusCode = 413;
      } else if (error.name === 'AbortError' || error.message?.includes('aborted')) {
        errorMessage = 'The request was interrupted. Please try again.';
        statusCode = 408;
      } else if (error.response?.status === 401) {
        errorMessage = 'Failed to authenticate with OpenAI API';
        statusCode = 503;
      }

      return res.status(statusCode).json({ 
        error: errorMessage,
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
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

  app.post('/api/reset', async (req, res) => {
    try {
      // Ensure session exists
      if (!req.session) {
        console.error('No session object in reset request');
        return res.status(500).json({ 
          error: 'Session middleware failure',
          details: 'No session object found during reset'
        });
      }

      // Clear and reinitialize session data
      req.session.chatContext = {
        messages: [],
        prompts: [],
        hasInitialPrompt: false
      };
      
      // Force save and wait for completion
      await new Promise<void>((resolve, reject) => {
        req.session.save((err) => {
          if (err) {
            console.error('Failed to save reset session:', {
              error: err.message,
              sessionID: req.sessionID,
              timestamp: new Date().toISOString()
            });
            reject(err);
          } else {
            console.log('Session reset successfully:', {
              sessionID: req.sessionID,
              timestamp: new Date().toISOString()
            });
            resolve();
          }
        });
      });

      // Verify session state after reset
      const verifySession = await new Promise<boolean>((resolve) => {
        req.session.reload((err) => {
          if (err) {
            console.error('Failed to verify reset session:', err);
            resolve(false);
          } else {
            resolve(!!req.session.chatContext);
          }
        });
      });

      if (!verifySession) {
        throw new Error('Failed to verify session state after reset');
      }

      res.json({ 
        message: 'Application state reset successfully',
        sessionID: req.sessionID,
        timestamp: new Date().toISOString()
      });
    } catch (error: any) {
      console.error('Reset error:', {
        error: error.message,
        stack: error.stack,
        sessionID: req.sessionID
      });
      res.status(500).json({ 
        error: 'Failed to reset application state',
        details: error.message
      });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}