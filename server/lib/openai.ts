import OpenAI from "openai";

// For conversation capabilities, use gpt-4-turbo-preview as it's optimized for chat
export const MODEL_VERSION = "gpt-4-turbo-preview";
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
          role: "system",
          content: "You are a test assistant. Respond with 'Connected' to verify the connection."
        },
        {
          role: "user",
          content: "Test connection"
        }
      ],
      temperature: 0,
      max_tokens: 10,
      seed: Date.now(),
      response_format: { type: "text" }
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
    let currentDelay = delay;

    for (let attempt = 0; attempt <= this.retryConfig.maxRetries; attempt++) {
      try {
        // Add jitter to prevent thundering herd
        if (attempt > 0) {
          currentDelay = delay * (1 + Math.random() * 0.1); // Add 0-10% jitter
          console.log(`Retry attempt ${attempt} after ${currentDelay}ms delay (with jitter)`);
          await new Promise(resolve => setTimeout(resolve, currentDelay));
          delay = Math.min(delay * 2, this.retryConfig.maxDelay || delay);
        }

        // Validate connection state before operation
        if (attempt === 0 && consecutiveFailures > 0) {
          console.log('Validating connection before operation due to previous failures');
          const testResult = await testConnection();
          if (!testResult.success) {
            throw new Error('Connection validation failed: ' + testResult.error);
          }
        }

        const result = await operation();
        
        // Reset failure counters on success
        if (attempt > 0) {
          console.log('Operation succeeded after retry');
          consecutiveFailures = 0;
          lastConnectionAttempt = Date.now();
        }
        return result;

      } catch (error: any) {
        lastError = error;
        consecutiveFailures++;
        
        // Enhanced error logging
        console.error(`Attempt ${attempt + 1} failed:`, {
          message: error.message,
          type: error.type,
          status: error.status,
          code: error.code,
          consecutiveFailures,
          timestamp: new Date().toISOString()
        });

        if (error.response) {
          console.error('API Error details:', {
            status: error.response.status,
            statusText: error.response.statusText,
            data: error.response.data
          });
        }

        // Don't retry on certain errors
        if (error.status === 401 || // Unauthorized
            error.status === 404 || // Not found
            error.status === 422 || // Validation error
            error.code === 'ECONNABORTED') { // Timeout
          console.error('Non-retryable error encountered:', error.message);
          throw error;
        }

        // Force client reset on connection errors
        if (error.code === 'ECONNREFUSED' || error.code === 'ETIMEDOUT') {
          console.log('Connection error detected, forcing client reset...');
          await resetInstance();
          // Don't throw immediately, let the retry loop continue
          continue;
        }

        // If we've hit the max retries, throw with a clear message
        if (attempt === this.retryConfig.maxRetries) {
          console.error('Max retries exceeded:', {
            attempts: attempt + 1,
            lastError: error.message
          });
          throw new Error(`Failed after ${attempt + 1} attempts: ${error.message}`);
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
        // Connection pool management
        const now = Date.now();
        const CONNECTION_CHECK_INTERVAL = 180000; // 3 minutes
        const RATE_LIMIT_THRESHOLD = 80; // Reset instance if we hit 80% of rate limit

        // More frequent health checks if we've had recent failures
        const checkInterval = consecutiveFailures > 0 ? 
          CONNECTION_CHECK_INTERVAL / (consecutiveFailures + 1) : 
          CONNECTION_CHECK_INTERVAL;

        if (now - lastConnectionAttempt > checkInterval) {
          console.log('Performing adaptive connection health check...', {
            timeSinceLastCheck: now - lastConnectionAttempt,
            consecutiveFailures,
            checkInterval
          });

          const testResult = await testConnection();
          if (!testResult.success) {
            console.error('Connection health check failed:', testResult.error);
            await resetInstance();
            throw new Error('Connection health check failed');
          }
          lastConnectionAttempt = now;
          
          // Reset failure counter on successful health check
          if (consecutiveFailures > 0) {
            console.log('Resetting failure counter after successful health check');
            consecutiveFailures = 0;
          }
        }

        // Rate limiting protection
        if (consecutiveFailures >= RATE_LIMIT_THRESHOLD) {
          console.log('Pre-emptive instance reset due to high failure rate');
          await resetInstance();
          consecutiveFailures = 0;
          throw new Error('Rate limit protection triggered');
        }

        // Check if too many consecutive failures
        if (consecutiveFailures >= 5) {
          console.log('Too many consecutive failures, forcing client reset');
          await resetInstance();
          consecutiveFailures = 0;
        }

        // Log request details
        console.log('Sending chat completion request:', {
          modelVersion: MODEL_VERSION,
          messageCount: messages.length,
          maxTokens,
          timestamp: new Date().toISOString()
        });

        // Enhanced chat completion configuration
        const completion = await this.client.chat.completions.create({
          model: MODEL_VERSION,
          messages: messages.map(msg => ({
            role: msg.role,
            content: msg.content
          })),
          temperature: 0.7, // Balanced between creativity and consistency
          max_tokens: maxTokens,
          presence_penalty: 0.6, // Encourage varied responses
          frequency_penalty: 0.5, // Reduce repetition
          stop,
          // Request a non-empty, complete response
          seed: Date.now(), // Ensure fresh responses
          response_format: { type: "text" }
        });
        
        // Enhanced response validation
        if (!completion?.choices?.length) {
          throw new Error('Empty response from OpenAI');
        }

        const responseContent = completion.choices[0]?.message?.content;
        if (!responseContent?.trim()) {
          throw new Error('Empty content in OpenAI response');
        }

        // Log successful response
        console.log('Chat completion succeeded:', {
          contentLength: responseContent.length,
          tokensUsed: completion.usage?.total_tokens,
          model: completion.model
        });

        return {
          success: true,
          response: responseContent,
          details: completion
        };
      } catch (error: any) {
        // Enhanced error logging with detailed diagnostics
        console.error('Chat completion failed:', {
          error: error.message,
          name: error.name,
          status: error.status,
          code: error.code,
          type: error.type,
          timestamp: new Date().toISOString(),
          consecutiveFailures,
          lastConnectionCheck: new Date(lastConnectionAttempt).toISOString(),
          timeSinceLastSuccess: lastConnectionAttempt ? Date.now() - lastConnectionAttempt : null
        });

        if (error.response?.data) {
          console.error('API Error details:', error.response.data);
        }

        // Track consecutive failures
        consecutiveFailures++;
        
        // Enhanced error handling and recovery with exponential backoff
        let clientMessage = 'Failed to get AI response. Please try again.';
        let shouldResetInstance = false;
        let retryDelay = Math.min(1000 * Math.pow(2, consecutiveFailures - 1), 10000); // Exponential backoff with 10s max

        switch (true) {
          case error.status === 429:
            clientMessage = 'Rate limit exceeded. Please try again in a moment.';
            shouldResetInstance = true;
            retryDelay = 2000 * (consecutiveFailures + 1); // Progressive backoff
            break;
          case error.code === 'ECONNREFUSED' || error.code === 'ETIMEDOUT':
            clientMessage = 'Connection to AI service failed. Please try again.';
            shouldResetInstance = true;
            retryDelay = 1500 * (consecutiveFailures + 1);
            break;
          case error.status === 500:
            clientMessage = 'AI service encountered an error. Please try again.';
            shouldResetInstance = consecutiveFailures > 2;
            retryDelay = 1000 * (consecutiveFailures + 1);
            break;
          case error.status === 401:
            clientMessage = 'Authentication error. Please check API configuration.';
            shouldResetInstance = true;
            break;
          default:
            shouldResetInstance = consecutiveFailures > 3;
            retryDelay = 1000 * Math.min(consecutiveFailures + 1, 5);
        }

        if (shouldResetInstance) {
          console.log('Resetting OpenAI instance due to error condition:', {
            error: error.message,
            consecutiveFailures,
            retryDelay
          });
          await resetInstance();
        }

        // Add retry delay and error context
        error.clientMessage = clientMessage;
        error.retryAfter = retryDelay;
        error.consecutiveFailures = consecutiveFailures;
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