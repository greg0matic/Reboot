import OpenAI from "openai";

// For conversation capabilities, use gpt-4-turbo-preview as it's optimized for chat
export const MODEL_VERSION = "gpt-4-turbo-preview";
export const TIMEOUT = 30000; // 30 seconds
export const MAX_RETRIES = 3;
export const INITIAL_RETRY_DELAY = 1000; // 1 second

// Add interface for structured response
interface ConversationResponse {
  conversation: {
    text: string;
    tone: string;
  };
  meal_metrics: {
    type: string;
    data: {
      name: string;
      description: string;
      metrics: {
        calories: number;
        fat_g: number;
        protein_g: number;
        carbs_g: number;
      };
      category: string;
    };
  };
  next_question: {
    text: string;
    tone: string;
    taxonomy_context: {
      category: string;
      purpose: string;
    };
  };
  bubble_answers: string[];
}

interface RetryConfig {
  maxRetries: number;
  initialDelay: number;
  maxDelay?: number;
}

interface APILog {
  timestamp: string;
  requestData: any;
  responseData: any;
  model: string;
  sessionId?: string;
  error?: string;
  contextState: {
    instructionVersion: string;
    messageCount: number;
    isSystemMessage: boolean;
  };
}

const DEFAULT_RETRY_CONFIG: RetryConfig = {
  maxRetries: MAX_RETRIES,
  initialDelay: INITIAL_RETRY_DELAY,
  maxDelay: 10000 // 10 seconds
};

let openaiClient: OpenAI | null = null;
let lastConnectionAttempt = 0;
let consecutiveFailures = 0;
let apiLogs: APILog[] = [];

function addApiLog(log: APILog) {
  // Add context tracking
  const enrichedLog = {
    ...log,
    contextState: {
      instructionVersion: log.requestData?.messages?.[0]?.content?.match(/version:\s*(\d+)/)?.[1] || 'unknown',
      messageCount: log.requestData?.messages?.length || 0,
      isSystemMessage: log.requestData?.messages?.[0]?.role === 'system'
    }
  };

  apiLogs.push(enrichedLog);
  if (apiLogs.length > 1000) {
    apiLogs = apiLogs.slice(-1000);
  }

  console.log('API Log added:', {
    timestamp: log.timestamp,
    model: log.model,
    instructionVersion: enrichedLog.contextState.instructionVersion,
    hasError: !!log.error
  });
}

export function exportLogsAsText(): string {
  return apiLogs.map(log => {
    return `[${log.timestamp}] ${log.model}\n` +
           `Request: ${JSON.stringify(log.requestData, null, 2)}\n` +
           `Response: ${JSON.stringify(log.responseData, null, 2)}\n` +
           (log.error ? `Error: ${log.error}\n` : '') +
           '----------------------------------------\n\n\n';
  }).join('\n');
}

export function clearLogs() {
  apiLogs.length = 0;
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
        if (attempt > 0) {
          currentDelay = delay * (1 + Math.random() * 0.1);
          console.log(`Retry attempt ${attempt} after ${currentDelay}ms delay (with jitter)`);
          await new Promise(resolve => setTimeout(resolve, currentDelay));
          delay = Math.min(delay * 2, this.retryConfig.maxDelay || delay);
        }

        if (attempt === 0 && consecutiveFailures > 0) {
          console.log('Validating connection before operation due to previous failures');
          const testResult = await testConnection();
          if (!testResult.success) {
            throw new Error('Connection validation failed: ' + testResult.error);
          }
        }

        const result = await operation();

        if (attempt > 0) {
          console.log('Operation succeeded after retry');
          consecutiveFailures = 0;
          lastConnectionAttempt = Date.now();
        }
        return result;

      } catch (error: any) {
        lastError = error;
        consecutiveFailures++;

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

        if (error.status === 401 || // Unauthorized
            error.status === 404 || // Not found
            error.status === 422 || // Validation error
            error.code === 'ECONNABORTED') {
          console.error('Non-retryable error encountered:', error.message);
          throw error;
        }

        if (error.code === 'ECONNREFUSED' || error.code === 'ETIMEDOUT') {
          console.log('Connection error detected, forcing client reset...');
          await resetInstance();
          continue;
        }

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
  }: ChatOptions): Promise<{
    success: boolean;
    response: ConversationResponse;
    details?: any;
  }> {
    return this.withRetry(async () => {
      try {
        const now = Date.now();
        const CONNECTION_CHECK_INTERVAL = 180000;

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

          if (consecutiveFailures > 0) {
            console.log('Resetting failure counter after successful health check');
            consecutiveFailures = 0;
          }
        }

        if (consecutiveFailures >= 5) {
          console.log('Too many consecutive failures, forcing client reset');
          await resetInstance();
          consecutiveFailures = 0;
        }

        // Create a new array with the format system message followed by user messages
        const formattedMessages = [
          {
            role: "system",
            content: "Always respond in the following JSON format:\n" +
                    "{\n" +
                    '  "conversation": { "text": string, "tone": string },\n' +
                    '  "meal_metrics": { "type": string, "data": { "name": string, "description": string, "metrics": { "calories": number, "fat_g": number, "protein_g": number, "carbs_g": number }, "category": string } },\n' +
                    '  "next_question": { "text": string, "tone": string, "taxonomy_context": { "category": string, "purpose": string } },\n' +
                    '  "bubble_answers": string[]\n' +
                    "}"
          },
          ...messages
        ];

        const requestData = {
          model: MODEL_VERSION,
          messages: formattedMessages,
          temperature,
          max_tokens: maxTokens,
          presence_penalty: presencePenalty,
          frequency_penalty: frequencyPenalty,
          stop,
          response_format: { type: "json_object" as const }
        };

        console.log('Sending messages to OpenAI:', {
          totalMessages: formattedMessages.length,
          systemMessage: messages[0]?.content,
          formatMessage: formattedMessages[0].content.substring(0, 50) + '...'
        });

        const completion = await this.client.chat.completions.create(requestData);

        // Parse the response content as JSON
        const responseContent = completion.choices[0]?.message?.content;
        if (!responseContent?.trim()) {
          throw new Error('Empty content in OpenAI response');
        }

        const parsedResponse = JSON.parse(responseContent) as ConversationResponse;

        addApiLog({
          timestamp: new Date().toISOString(),
          requestData,
          responseData: completion,
          model: MODEL_VERSION,
          sessionId,
          contextState: {
            instructionVersion: '1',
            messageCount: messages.length,
            isSystemMessage: messages[0]?.role === 'system'
          }
        });

        return {
          success: true,
          response: parsedResponse,
          details: completion
        };

      } catch (error: any) {
        addApiLog({
          timestamp: new Date().toISOString(),
          requestData: {
            model: MODEL_VERSION,
            messages,
            temperature,
            maxTokens
          },
          responseData: null,
          model: MODEL_VERSION,
          sessionId,
          error: error.message,
          contextState: {
            instructionVersion: '1',
            messageCount: messages.length,
            isSystemMessage: messages[0]?.role === 'system'
          }
        });

        throw error;
      }
    });
  }
}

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

export async function testConnection(): Promise<{
  success: boolean;
  message?: string;
  error?: string;
  details?: any;
}> {
  console.log('Starting OpenAI connection test...');

  try {
    if (!process.env.OPENAI_API_KEY) {
      throw new Error('OpenAI API key is missing');
    }

    const apiKey = process.env.OPENAI_API_KEY.trim();
    console.log('API Key validation:', {
      length: apiKey.length,
      format: apiKey.startsWith('sk-') ? 'standard key' : 'organization key',
      prefix: apiKey.substring(0, 3) + '...'
    });

    console.log('Initializing OpenAI client...');
    const client = new OpenAI({
      apiKey: apiKey,
      timeout: TIMEOUT,
      maxRetries: 0
    });

    console.log('Making test API call...');
    const completion = await client.chat.completions.create({
      model: MODEL_VERSION,
      messages: [
        {
          role: "system",
          content: "You are a test assistant. Respond with JSON containing { 'status': 'connected' }."
        },
        {
          role: "user",
          content: "Test connection"
        }
      ],
      temperature: 0,
      max_tokens: 10,
      response_format: { type: "json_object" as const }
    });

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