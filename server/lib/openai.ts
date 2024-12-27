import OpenAI from "openai";

// Add to the top level
let systemMessageInitialized = false; // Persistent across instances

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

// Add interface for API logs
interface APILog {
  timestamp: string;
  requestData: any;
  responseData: any;
  model: string;
  sessionId?: string;
  error?: string;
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

// In-memory storage for API logs (will be moved to file system storage later)
let apiLogs: APILog[] = [];

// Function to add a new log entry
function addApiLog(log: APILog) {
  apiLogs.push(log);
  // Keep only last 1000 logs in memory
  if (apiLogs.length > 1000) {
    apiLogs = apiLogs.slice(-1000);
  }
  console.log('API Log added:', {
    timestamp: log.timestamp,
    model: log.model,
    hasError: !!log.error
  });
}

// Function to get all logs
export function getApiLogs(): APILog[] {
  return apiLogs;
}

// Function to export logs as text
export function exportLogsAsText(): string {
  return apiLogs.map(log => {
    return `[${log.timestamp}] ${log.model}\n` +
           `Request: ${JSON.stringify(log.requestData, null, 2)}\n` +
           `Response: ${JSON.stringify(log.responseData, null, 2)}\n` +
           (log.error ? `Error: ${log.error}\n` : '') +
           '----------------------------------------\n\n\n';
  }).join('\n');
}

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
  sessionId?: string;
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
    stop = ["---OPTIONS END---"],
    sessionId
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

        // Optimize message handling for system instructions
        let optimizedMessages;
        const systemMessage = messages.find(msg => msg.role === 'system');

        if (!systemMessageInitialized && systemMessage) {
          // First time seeing system message in any instance
          console.log('Initializing system message for the first time globally');
          optimizedMessages = [...messages];
          systemMessageInitialized = true;
        } else {
          // System already initialized, filter it out
          console.log('System message already initialized globally, filtering out system message');
          optimizedMessages = messages.filter(msg => msg.role !== 'system');
        }

        // Log request data
        const requestData = {
          model: MODEL_VERSION,
          messages: optimizedMessages,
          temperature,
          max_tokens: maxTokens,
          presence_penalty: presencePenalty,
          frequency_penalty: frequencyPenalty,
          stop
        };

        console.log('Sending optimized messages to OpenAI:', {
          totalMessages: optimizedMessages.length,
          hasSystemMessage: optimizedMessages.some(m => m.role === 'system'),
          systemInitialized: systemMessageInitialized
        });

        // Enhanced chat completion configuration with optimized messages
        const completion = await this.client.chat.completions.create(requestData);

        // Log successful response
        addApiLog({
          timestamp: new Date().toISOString(),
          requestData,
          responseData: completion,
          model: MODEL_VERSION,
          sessionId
        });

        if (!completion?.choices?.length) {
          throw new Error('Empty response from OpenAI');
        }

        const responseContent = completion.choices[0]?.message?.content;
        if (!responseContent?.trim()) {
          throw new Error('Empty content in OpenAI response');
        }

        return {
          success: true,
          response: responseContent,
          details: completion
        };
      } catch (error: any) {
        // Log error response
        addApiLog({
          timestamp: new Date().toISOString(),
          requestData: {
            model: MODEL_VERSION,
            messages,
            temperature,
            max_tokens: maxTokens
          },
          responseData: null,
          model: MODEL_VERSION,
          sessionId,
          error: error.message
        });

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
  systemMessageInitialized = false; //reset the global flag on reset
}