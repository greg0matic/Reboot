import OpenAI from "openai";

export const MODEL_VERSION = "gpt-4-0125-preview";
export const TIMEOUT = 30000; // 30 seconds
export const MAX_RETRIES = 3;
export const INITIAL_RETRY_DELAY = 1000; // 1 second

interface RetryConfig {
  maxRetries: number;
  initialDelay: number;
  maxDelay?: number;
}

const DEFAULT_RETRY_CONFIG: RetryConfig = {
  maxRetries: MAX_RETRIES,
  initialDelay: INITIAL_RETRY_DELAY,
  maxDelay: 10000 // 10 seconds
};

// Shared OpenAI client instance with connection state
let openaiClient: OpenAI | null = null;
let lastConnectionAttempt = 0;
let consecutiveFailures = 0;

export async function testConnection(): Promise<{
  success: boolean;
  message?: string;
  error?: string;
  details?: any;
}> {
  console.log('Starting OpenAI connection test...');
  
  try {
    // 1. Verify API key presence and format
    if (!process.env.OPENAI_API_KEY) {
      throw new Error('OpenAI API key is missing');
    }

    const apiKey = process.env.OPENAI_API_KEY.trim();
    console.log('API Key validation:', {
      length: apiKey.length,
      format: apiKey.startsWith('sk-proj-') ? 'project key' : 'standard key',
      prefix: apiKey.substring(0, 8) + '...'
    });

    // 2. Initialize client with minimal config
    console.log('Initializing OpenAI client...');
    const client = new OpenAI({
      apiKey: apiKey,
      timeout: TIMEOUT,
      maxRetries: 0   // No retries for testing
    });

    // 3. Make a simple API call
    console.log('Making test API call...');
    const completion = await client.chat.completions.create({
      model: MODEL_VERSION,
      messages: [
        {
          role: "user",
          content: "Say 'test' in one word to verify connection"
        }
      ],
      temperature: 0,
      max_tokens: 1
    });

    // 4. Verify response
    console.log('Received response:', {
      id: completion.id,
      model: completion.model,
      content: completion.choices[0]?.message?.content,
      created: completion.created
    });

    return {
      success: true,
      message: 'Successfully connected to OpenAI API',
      details: completion
    };

  } catch (error: any) {
    console.error('Connection test failed:', {
      name: error.name,
      message: error.message,
      status: error.status,
      code: error.code,
      type: error.type
    });

    if (error.response) {
      console.error('API Error details:', {
        status: error.response.status,
        statusText: error.response.statusText,
        data: error.response.data
      });
    }

    return {
      success: false,
      error: error.message,
      details: error.response?.data || error
    };
  }
}

interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface ChatOptions {
  messages: ChatMessage[];
  maxTokens?: number;
  temperature?: number;
  presencePenalty?: number;
  frequencyPenalty?: number;
  stop?: string[];
}

export class OpenAIWrapper {
  private client: OpenAI;
  private retryConfig: RetryConfig;
  private lastError: Error | null = null;
  
  constructor(apiKey: string, retryConfig: RetryConfig = DEFAULT_RETRY_CONFIG) {
    if (!apiKey?.trim()) {
      throw new Error('OpenAI API key is required');
    }
    
    this.retryConfig = retryConfig;
    this.client = new OpenAI({
      apiKey: apiKey.trim(),
      timeout: TIMEOUT,
      maxRetries: 0 // We handle retries ourselves
    });
  }

  private async withRetry<T>(operation: () => Promise<T>): Promise<T> {
    let lastError: Error | null = null;
    let delay = this.retryConfig.initialDelay;

    for (let attempt = 0; attempt <= this.retryConfig.maxRetries; attempt++) {
      try {
        if (attempt > 0) {
          console.log(`Retry attempt ${attempt} after ${delay}ms delay`);
          await new Promise(resolve => setTimeout(resolve, delay));
          delay = Math.min(delay * 2, this.retryConfig.maxDelay || delay);
        }

        const result = await operation();
        if (attempt > 0) {
          console.log('Operation succeeded after retry');
          consecutiveFailures = 0;
        }
        return result;

      } catch (error: any) {
        lastError = error;
        consecutiveFailures++;
        
        console.error(`Attempt ${attempt + 1} failed:`, {
          error: error.message,
          type: error.type,
          status: error.status,
          consecutiveFailures
        });

        // Don't retry on certain errors
        if (error.status === 401 || // Unauthorized
            error.status === 404 || // Not found
            error.status === 422) { // Validation error
          throw error;
        }
      }
    }

    this.lastError = lastError;
    throw lastError;
  }
  
  async chat({
    messages,
    maxTokens = 500,
    temperature = 0.7,
    presencePenalty = 0.6,
    frequencyPenalty = 0.5,
    stop = ["---OPTIONS END---"]
  }: ChatOptions) {
    return this.withRetry(async () => {
      try {
        // Check if too many consecutive failures
        if (consecutiveFailures >= 5) {
          console.log('Too many consecutive failures, forcing client reset');
          await resetInstance();
          consecutiveFailures = 0;
        }

        const completion = await this.client.chat.completions.create({
          model: MODEL_VERSION,
          messages: messages.map(msg => ({
            role: msg.role,
            content: msg.content
          })),
          temperature,
          max_tokens: maxTokens,
          presence_penalty: presencePenalty,
          frequency_penalty: frequencyPenalty,
          stop
        });
        
        // Validate response
        if (!completion.choices?.[0]?.message?.content) {
          throw new Error('Invalid response format from OpenAI');
        }

        return {
          success: true,
          response: completion.choices[0].message.content,
          details: completion
        };
      } catch (error: any) {
        console.error('Chat completion failed:', {
          error: error.message,
          name: error.name,
          status: error.status,
          timestamp: new Date().toISOString(),
          consecutiveFailures
        });
        
        // Enhance error message for client
        const clientMessage = error.status === 429 ? 
          'Rate limit exceeded. Please try again in a moment.' :
          'Failed to get AI response. Please try again.';
        
        error.clientMessage = clientMessage;
        throw error;
      }
    });
  }
}

// Singleton instance getter
let instance: OpenAIWrapper | null = null;

export async function getOpenAIWrapper() {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error('OpenAI API key is not configured');
  }
  
  if (!instance) {
    instance = new OpenAIWrapper(process.env.OPENAI_API_KEY);
  }
  
  return instance;
}

export async function resetInstance() {
  instance = null;
}
