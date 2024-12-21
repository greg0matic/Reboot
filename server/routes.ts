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

// Initialize OpenAI client with proper configuration and validation
const MODEL_VERSION = "gpt-4-0613"; // Do not change unless explicitly requested

let openaiClient: OpenAI | null = null;

async function getOpenAIClient() {
  if (openaiClient) {
    return openaiClient;
  }

  if (!process.env.OPENAI_API_KEY) {
    console.error('OpenAI API key is missing');
    throw new Error('OpenAI API key is not configured');
  }

  // API key validation with improved format checking
  const key = process.env.OPENAI_API_KEY.trim();
  
  console.log('Validating API key format:', {
    keyLength: key.length,
    keyPrefix: key.substring(0, 8) + '***',
    isProjKey: key.startsWith('sk-proj-'),
    isStandardKey: key.startsWith('sk-'),
    hasBase64Chars: /^[A-Za-z0-9+/=_-]+$/.test(key),
    timestamp: new Date().toISOString()
  });

  // Validate key format - support both standard and project keys
  if (!key.startsWith('sk-') && !key.startsWith('sk-proj-')) {
    const error = 'OpenAI API key must start with sk- or sk-proj-';
    console.error(error, {
      keyPrefix: key.substring(0, 4) + '***',
      timestamp: new Date().toISOString()
    });
    throw new Error(error);
  }

  // Validate key format follows expected pattern
  if (!/^sk-(?:proj-)?[A-Za-z0-9+/=_-]+$/.test(key)) {
    const error = 'OpenAI API key contains invalid characters';
    console.error(error, {
      timestamp: new Date().toISOString()
    });
    throw new Error(error);
  }
  
  if (key.length < 20) {
    const error = 'OpenAI API key is too short (should be at least 20 characters)';
    console.error(error, {
      keyLength: key.length,
      timestamp: new Date().toISOString()
    });
    throw new Error(error);
  }

  console.log('API key format validation passed:', {
    keyPrefix: key.substring(0, 8) + '***',
    keyLength: key.length,
    timestamp: new Date().toISOString()
  });

  try {
    console.log('Attempting to initialize OpenAI client with configuration:', {
      timeout: 60000,
      maxRetries: 2,
      keyPrefix: key.substring(0, 8) + '***',
      keyLength: key.length,
      timestamp: new Date().toISOString()
    });

    // Initialize with more lenient settings for initial connection
    openaiClient = new OpenAI({
      apiKey: key,
      timeout: 60000, // 60 second timeout
      maxRetries: 2,
      defaultHeaders: {
        'OpenAI-Beta': 'assistants=v1'
      }
    });

    console.log('OpenAI client instance created, testing connection...');

    // Validate connection with a minimal test request
    const testResponse = await openaiClient.chat.completions.create({
      model: MODEL_VERSION,
      messages: [{ role: 'system', content: 'Connection test' }],
      max_tokens: 1,
      temperature: 0
    });

    console.log('Test request successful:', {
      model: testResponse.model,
      organization: openaiClient.organization || 'default',
      responseStatus: 'success',
      timestamp: new Date().toISOString()
    });

    return openaiClient;
  } catch (error: any) {
    openaiClient = null; // Reset on failure
    
    console.error('OpenAI initialization failed. Details:', {
      name: error.name,
      message: error.message,
      status: error.response?.status,
      statusText: error.response?.statusText,
      type: error.type,
      stack: error.stack,
      timestamp: new Date().toISOString()
    });

    // Detailed error handling with specific messages
    if (error.response?.status === 401) {
      throw new Error('Authentication failed: Invalid API key or unauthorized access');
    } else if (error.response?.status === 429) {
      throw new Error('Rate limit exceeded: Too many requests. Please try again in a few minutes');
    } else if (error.response?.status === 402 || error.message.includes('insufficient_quota')) {
      throw new Error('Insufficient quota: Please check your OpenAI account balance');
    } else if (error.message.includes('ECONNREFUSED') || error.message.includes('ETIMEDOUT')) {
      throw new Error('Connection failed: Could not reach OpenAI API. Please check your network connection');
    } else if (error.message.includes('socket hang up') || error.message.includes('network timeout')) {
      throw new Error('Request timeout: The connection to OpenAI timed out. Please try again');
    }
    
    // If we don't have a specific error handler, throw the original error with additional context
    throw new Error(`OpenAI initialization failed: ${error.message}`);
  }
}

// Test OpenAI connection and API key validity
async function testOpenAIConnection() {
  console.log('Starting OpenAI connection test...');
  
  try {
    // First validate environment
    if (!process.env.OPENAI_API_KEY) {
      console.error('OpenAI API key missing in environment');
      throw new Error('OpenAI API key is missing');
    }

    // Validate API key format
    const apiKey = process.env.OPENAI_API_KEY.trim();
    if (!apiKey.startsWith('sk-') && !apiKey.startsWith('sk-proj-')) {
      console.error('Invalid OpenAI API key format detected');
      throw new Error('OpenAI API key must start with sk- or sk-proj-');
    }
    
    if (apiKey.length < 20) {
      console.error('OpenAI API key is too short');
      throw new Error('Invalid OpenAI API key format: Key is too short');
    }

    // Log key details (safely)
    console.log('API key details:', {
      present: true,
      length: process.env.OPENAI_API_KEY.length,
      prefix: process.env.OPENAI_API_KEY.substring(0, 3),
      timestamp: new Date().toISOString()
    });

    // Initialize client with strict settings
    const client = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
      timeout: 30000,
      maxRetries: 3,
    });

    console.log('Client initialized, testing API connection...');

    // Attempt a test request with explicit error handling
    const testResponse = await client.chat.completions.create({
      model: MODEL_VERSION,
      messages: [{
        role: 'user',
        content: 'Test connection'
      }],
      max_tokens: 5,
      temperature: 0.1
    }).catch(error => {
      console.error('OpenAI test request failed:', {
        name: error.name,
        message: error.message,
        status: error.status,
        type: error.type
      });
      throw error;
    });

    console.log('Test request successful:', {
      model: testResponse.model,
      created: testResponse.created,
      usage: testResponse.usage,
      timestamp: new Date().toISOString()
    });

    return {
      success: true,
      model: testResponse.model,
      message: 'Connection successful',
      details: {
        created: testResponse.created,
        usage: testResponse.usage
      }
    };
  } catch (error: any) {
    console.error('OpenAI connection test failed. Details:', {
      name: error.name,
      message: error.message,
      type: error.type,
      status: error.response?.status,
      statusText: error.response?.statusText,
      data: error.response?.data,
      headers: error.response?.headers
    });

    let errorMessage = 'Connection test failed';
    if (error.response?.status === 401) {
      errorMessage = 'Invalid API key or authentication failed';
    } else if (error.response?.status === 429) {
      errorMessage = 'Rate limit exceeded';
    } else if (error.message.includes('timeout')) {
      errorMessage = 'Connection timed out';
    }

    return {
      success: false,
      error: errorMessage,
      type: error.type,
      status: error.response?.status,
      details: error.message
    };
  }
}

const SYSTEM_PROMPT = `CRITICAL: You are a specialized AI assistant that MUST output responses in this EXACT format:

1. First, write a plain text message (no markdown, no formatting)
2. Add exactly TWO newlines after your message
3. Then add these EXACT markers with JSON:

---OPTIONS START---
{
  "bubbles": [
    {
      "text": "First option text",
      "value": "first_option",
      "style": "default"
    },
    {
      "text": "Second option text", 
      "value": "second_option",
      "style": "default"
    }
  ]
}
---OPTIONS END---

❗️CRITICAL❗️
- Your response MUST contain these EXACT markers
- JSON MUST be valid and match this EXACT structure
- Include 2-4 options in bubbles array
- NO formatting, NO markdown, NO bullet points
- ONLY plain text followed by options

Example response:
Hello! I'm here to help with your mobile app development.

---OPTIONS START---
{
  "bubbles": [
    {
      "text": "Tell me about features",
      "value": "features",
      "style": "default"
    },
    {
      "text": "Get development help",
      "value": "help",
      "style": "default"
    }
  ]
}
---OPTIONS END---

❗️CRITICAL❗️
- Your response MUST contain these EXACT markers
- JSON MUST be valid and match this EXACT structure
- Include 2-4 options in bubbles array
- NO formatting, NO markdown, NO bullet points
- ONLY plain text followed by options

Example response:
Hello! I'm here to help with your mobile app development.

---OPTIONS START---
{
  "bubbles": [
    {
      "text": "Tell me about features",
      "value": "features",
      "style": "default"
    },
    {
      "text": "Get development help",
      "value": "help",
      "style": "default"
    }
  ]
}
---OPTIONS END---`;

const EXAMPLE_RESPONSE = `Welcome! I'm here to help.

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

function truncateContext(messages: Array<OpenAI.Chat.ChatCompletionMessageParam>, currentPrompt: string): Array<OpenAI.Chat.ChatCompletionMessageParam> {
  const MAX_MESSAGES = 30;
  const MAX_TOKENS = 7000;

  const nonSystemMessages = messages.filter(m => m.role !== 'system');
  const recentMessages = nonSystemMessages.slice(-8);
  let olderMessages = nonSystemMessages.slice(0, -8);

  const estimateTokens = (content: string | null | undefined) => 
    content ? Math.ceil(content.length / 4) : 0;

  let totalTokens = olderMessages.reduce((acc, msg) => 
    acc + estimateTokens(typeof msg.content === 'string' ? msg.content : undefined), 0
  );

  while (totalTokens > MAX_TOKENS && olderMessages.length > 0) {
    olderMessages = olderMessages.slice(1);
    totalTokens = olderMessages.reduce((acc, msg) => 
      acc + estimateTokens(typeof msg.content === 'string' ? msg.content : undefined), 0
    );
  }

  const systemMessage: OpenAI.Chat.ChatCompletionMessageParam = {
    role: 'system',
    content: createSystemPrompt(currentPrompt) || ''
  };

  const result: Array<OpenAI.Chat.ChatCompletionMessageParam> = [
    systemMessage,
    ...olderMessages,
    ...recentMessages
  ];

  return result.slice(0, MAX_MESSAGES);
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
    checkPeriod: 24 * 60 * 60 * 1000, // 24 hours
    ttl: 24 * 60 * 60 * 1000,         // 24 hours
    stale: false
  });

  memoryStore.on('error', function(error) {
    console.error('Session store error:', error);
  });

  // Test OpenAI connection endpoint
  app.get('/api/test-openai', async (_req, res) => {
    try {
      console.log('Testing OpenAI connection...');
      
      if (!process.env.OPENAI_API_KEY?.trim()) {
        console.error('OpenAI API key missing');
        return res.status(400).json({
          status: 'error',
          message: 'OpenAI API key is not configured',
          details: 'Please provide a valid API key'
        });
      }

      // Log key format details (safely)
      const key = process.env.OPENAI_API_KEY.trim();
      console.log('API key details:', {
        present: true,
        length: key.length,
        prefix: key.substring(0, 8) + '***',
        isProjKey: key.startsWith('sk-proj-'),
        isStandardKey: key.startsWith('sk-'),
        timestamp: new Date().toISOString()
      });

      // Validate key format
      if (!key.startsWith('sk-') && !key.startsWith('sk-proj-')) {
        console.error('Invalid API key format');
        return res.status(400).json({
          status: 'error',
          message: 'Invalid API key format',
          details: 'API key must start with sk- or sk-proj-'
        });
      }

      if (key.length < 20) {
        console.error('API key too short');
        return res.status(400).json({
          status: 'error',
          message: 'Invalid API key length',
          details: 'API key must be at least 20 characters long'
        });
      }

      // Initialize client and test connection
      console.log('Initializing OpenAI client for connection test:', {
        keyType: key.startsWith('sk-proj-') ? 'project' : 'standard',
        keyLength: key.length,
        model: MODEL_VERSION,
        timestamp: new Date().toISOString()
      });

      const client = await getOpenAIClient();
      if (!client) {
        throw new Error('Failed to initialize OpenAI client');
      }

      console.log('Testing API connection with minimal request...');
      
      try {
        // Make a test request with minimal tokens
        const testResponse = await client.chat.completions.create({
          model: MODEL_VERSION,
          messages: [{ role: 'system', content: 'Connection test' }],
          max_tokens: 1,
          temperature: 0
        });

        // Log successful connection details
        console.log('Connection test details:', {
          success: true,
          model: testResponse.model,
          organization: client.organization || 'default',
          keyType: key.startsWith('sk-proj-') ? 'project' : 'standard',
          timestamp: new Date().toISOString()
        });

        console.log('Connection test successful:', {
          model: testResponse.model,
          organization: client.organization || 'default',
          created: testResponse.created,
          timestamp: new Date().toISOString()
        });

        return res.json({
          success: true,
          model: testResponse.model,
          message: 'OpenAI connection successful',
          details: {
            organization: client.organization || 'default',
            created: testResponse.created,
            usage: testResponse.usage,
            keyType: key.startsWith('sk-proj-') ? 'project' : 'standard'
          }
        });
      } catch (error: any) {
        console.error('OpenAI test request failed:', {
          name: error.name,
          message: error.message,
          status: error.status,
          type: error.type
        });
        throw error;
      }

      res.json({
        status: 'ok',
        success: true,
        model: testResponse.model,
        message: 'OpenAI connection successful',
        details: {
          organization: client.organization || 'default',
          created: testResponse.created,
          usage: testResponse.usage,
          keyType: key.startsWith('sk-proj-') ? 'project' : 'standard'
        }
      });
    } catch (error: any) {
      console.error('OpenAI test failed:', {
        name: error.name,
        message: error.message,
        status: error.response?.status,
        type: error.type,
        timestamp: new Date().toISOString()
      });

      let statusCode = 503;
      let errorMessage = 'Failed to connect to OpenAI';
      let errorDetails = error.message;

      // Handle project API key specific errors
      if (error.response?.status === 401) {
        statusCode = 401;
        const isProjectKey = process.env.OPENAI_API_KEY?.startsWith('sk-proj-');
        errorMessage = isProjectKey 
          ? 'Project API key authentication failed' 
          : 'Invalid API key or unauthorized';
        errorDetails = isProjectKey
          ? 'The provided project API key was rejected. Please ensure it has the necessary permissions.'
          : 'The provided API key was rejected by OpenAI';
      } else if (error.response?.status === 429) {
        statusCode = 429;
        errorMessage = 'Rate limit exceeded';
        errorDetails = 'Please wait a few minutes and try again';
      } else if (error.response?.status === 402 || error.message?.includes('insufficient_quota')) {
        statusCode = 402;
        errorMessage = 'Insufficient quota';
        errorDetails = 'Please check your OpenAI account balance and project limits';
      } else if (error.message?.includes('ECONNREFUSED') || error.message?.includes('ETIMEDOUT')) {
        statusCode = 503;
        errorMessage = 'Connection timeout';
        errorDetails = 'Could not reach OpenAI API. Please check your network connection';
      }

      res.status(statusCode).json({
        status: 'error',
        message: errorMessage,
        details: errorDetails,
        type: error.type,
        timestamp: new Date().toISOString()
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

  app.use(sessionMiddleware);
  app.use(contextMiddleware);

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
          const defaultSystemMessage: OpenAI.Chat.ChatCompletionSystemMessageParam = {
            role: 'system',
            content: createSystemPrompt(prompt || undefined)
          };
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
        // Get the OpenAI client
        const client = await getOpenAIClient();
        console.log('OpenAI configuration:', {
          model: MODEL_VERSION,
          timeout: client.timeout,
          maxRetries: client.maxRetries,
          apiKeyLength: process.env.OPENAI_API_KEY?.length || 0
        });

        console.log('Initiating OpenAI API request...');
        const completion = await Promise.race([
          client.chat.completions.create({
            model: MODEL_VERSION,
            messages: chatContext.messages,
            temperature: 0.0, // Zero temperature for maximum consistency
            max_tokens: 1000,
            presence_penalty: 0.0,
            frequency_penalty: 0.0,
            top_p: 1.0,
            stop: ["```", "---", "Options:"], // Prevent formatting issues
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
          console.error('Empty response from OpenAI');
          throw new Error('No response content received from OpenAI');
        }

        console.log('Raw OpenAI response:', {
          content: responseContent,
          hasOptionsStart: responseContent.includes('---OPTIONS START---'),
          hasOptionsEnd: responseContent.includes('---OPTIONS END---'),
          hasJsonBubbles: responseContent.includes('"bubbles":'),
          fullResponse: responseContent
        });

        // Validate response format
        if (!responseContent.includes('---OPTIONS START---') || 
            !responseContent.includes('---OPTIONS END---')) {
          console.error('Invalid response format - missing markers:', responseContent);
          throw new Error('Response format invalid - regenerating');
        }

        // Strict format validation
        const formatRegex = /^[^-]+\n\n---OPTIONS START---[\s\S]*\{\s*"bubbles":/;
        if (!formatRegex.test(responseContent)) {
          console.error('Response format validation failed:', {
            content: responseContent,
            error: 'Missing required format elements'
          });
          throw new Error('Response format invalid - must start with message, two newlines, then options');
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
          interface Bubble {
            text: string;
            value: string;
            style: string;
          }
          
          if (!parsed.bubbles || !Array.isArray(parsed.bubbles) || 
              !parsed.bubbles.every((b: Bubble) => b.text && b.value && b.style)) {
            throw new Error('Invalid bubbles structure');
          }
        } catch (error) {
          console.error('JSON validation failed:', error, '\nResponse:', responseContent);
          throw new Error('Response JSON invalid - regenerating');
        }

        // Format the response if needed
        let formattedContent = responseContent;
        if (!responseContent.includes('---OPTIONS START---')) {
          formattedContent = `${responseContent.trim()}\n\n---OPTIONS START---\n{\n  "bubbles": [\n    {\n      "text": "Continue",\n      "value": "continue",\n      "style": "default"\n    }\n  ]\n}\n---OPTIONS END---`;
        }

        // Add assistant response to context
        if (responseContent) {
          const assistantMessage: OpenAI.Chat.ChatCompletionMessageParam = {
            role: 'assistant',
            content: responseContent || ''
          };
          req.session.chatContext.messages.push(assistantMessage);
        }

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

  app.delete('/api/templates', (_req, res) => {
    try {
      global.customTemplates = [];
      res.json({ message: 'All custom templates deleted successfully' });
    } catch (error) {
      console.error('Error deleting templates:', error);
      res.status(500).json({ error: 'Failed to delete templates' });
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

      console.log('Session state:', {
        id: req.sessionID,
        ...sessionData
      });

      req.session.save((err) => {
        if (err) {
          console.error('Failed to save session:', {
            error: err.message,
            sessionID: req.sessionID,
            timestamp: new Date().toISOString()
          });
        } else {
          console.log('Session state saved:', {
            sessionID: req.sessionID,
            hasContext: sessionData.hasContext,
            timestamp: new Date().toISOString()
          });
        }
      });

      res.json(sessionData);
    } catch (error: any) {
      console.error('Session status error:', {
        error: error.message,
        stack: error.stack,
        sessionID: req.sessionID
      });
      res.status(500).json({
        error: 'Failed to get session status',
        details: error.message
      });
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