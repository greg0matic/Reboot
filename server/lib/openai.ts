import OpenAI from "openai";

// For conversation capabilities, use gpt-4-turbo-preview as it's optimized for chat
export const MODEL_VERSION = "gpt-4o-2024-08-06";
export const TIMEOUT = 30000; // 30 seconds
export const MAX_RETRIES = 3;
export const INITIAL_RETRY_DELAY = 1000; // 1 second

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
      instructionVersion: log.requestData?.messages?.[0]?.request_content?.match(/version:\s*(\d+)/)?.[1] || 'unknown',
      messageCount: log.requestData?.messages?.length || 0,
      isSystemMessage: log.requestData?.messages?.[0]?.role === 'system'
    }
  };

  apiLogs.push(enrichedLog);
  if (apiLogs.length > 1000) {
    apiLogs = apiLogs.slice(-1000);
  }

  // Detailed console logging
  console.log('\n=== API LOG ===');
  console.log('Timestamp:', log.timestamp);
  console.log('Model:', log.model);
  console.log('Request:', JSON.stringify(log.requestData, null, 2));
  console.log('Response:', JSON.stringify(log.responseData, null, 2));
  if (log.error) console.log('Error:', log.error);
  console.log('==============\n');
}

export function exportLogsAsText(): string {
  if (apiLogs.length === 0) {
    return 'No logs available';
  }
  const logText = apiLogs.map(log => {
    return `[${log.timestamp}] ${log.model}\nRequest: ${JSON.stringify(log.requestData, null, 2)}\nResponse: ${JSON.stringify(log.responseData, null, 2)}${log.error ? '\nError: ' + log.error : ''}\n----------------------------------------\n\n`;
  }).join('\n');

  // Write to file system as backup
  const fs = require('fs');
  const path = require('path');
  fs.writeFileSync(
    path.join(process.cwd(), 'attached_assets', 'openai-logs.txt'),
    logText,
    { flag: 'w' }
  );
  
  return logText;
}

export function clearLogs() {
  // Clear memory logs
  apiLogs = [];
  
  // Clear file logs
  const fs = require('fs');
  const path = require('path');
  const assetsDir = path.join(process.cwd(), 'attached_assets');
  const logPath = path.join(assetsDir, 'openai-logs.txt');
  
  try {
    // Ensure directory exists with proper permissions
    if (!fs.existsSync(assetsDir)) {
      fs.mkdirSync(assetsDir, { recursive: true, mode: 0o755 });
    }
    
    // Write empty string with explicit permissions
    fs.writeFileSync(logPath, '', { 
      flag: 'w',
      mode: 0o644,
      encoding: 'utf8'
    });
    
    // Verify the operation
    if (fs.existsSync(logPath)) {
      const stats = fs.statSync(logPath);
      if (stats.size === 0) {
        console.log('Logs cleared successfully');
        return true;
      }
    }
    throw new Error('Failed to verify log file was cleared');
  } catch (error) {
    console.error('Error clearing logs:', error);
    throw new Error(`Failed to clear logs: ${error.message}`);
  }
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

        // Only validate after repeated failures
        if (attempt === 0 && consecutiveFailures > 5) {
          console.log('Validating connection after multiple failures');
          const testResult = await testConnection();
          if (!testResult.success && testResult.error?.includes('API')) {
            throw new Error('Connection validation failed: ' + testResult.error);
          }
        }

        // Direct operation call without extra wrapping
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
    response: any;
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
            console.warn('Connection health check warning:', testResult.error);
            // Only reset instance if we have a specific API error
            if (testResult.error?.includes('API')) {
              await resetInstance();
            }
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

        // Use the messages array directly since system message is already included
        const formattedMessages = messages;

        const requestData = {
          model: MODEL_VERSION,
          messages: formattedMessages,
          temperature,
          max_tokens: maxTokens,
          presence_penalty: presencePenalty,
          frequency_penalty: frequencyPenalty,
          stop
        };

        console.log('Sending messages to OpenAI:', {
          totalMessages: formattedMessages.length,
          systemMessage: messages[0]?.request_content || '',
          formatMessage: formattedMessages[0]?.request_content?.substring(0, 50) + '...' || ''
        });

        const completion = await this.client.chat.completions.create({
          ...requestData,
          response_format: { type: "json_object" }
        });

        const responseContent = completion.choices[0]?.message?.content;
        if (!responseContent?.trim()) {
          throw new Error('Empty content in OpenAI response');
        }

        try {
          const parsedResponse = JSON.parse(responseContent);

          // Log API transaction before returning response 
          addApiLog({
            timestamp: new Date().toISOString(),
            requestData: {
              messages: messages,
              model: MODEL_VERSION,
              temperature,
              maxTokens
            },
            responseData: parsedResponse,
            model: MODEL_VERSION,
            sessionId,
            contextState: {
              instructionVersion: process.env.CURRENT_INSTRUCTION_FILENAME || 'unknown',
              messageCount: messages.length,
              isSystemMessage: messages[0]?.role === 'system'
            }
          });

          return {
            success: true,
            response: parsedResponse,
            details: completion
          };
        } catch (error) {
          console.error('JSON parsing error:', error);
          throw new Error('Invalid JSON response from OpenAI');
        }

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
            instructionVersion: process.env.CURRENT_INSTRUCTION_FILENAME || 'unknown',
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
          role: "developer",
          content: "You are an assistant that always outputs responses as JSON objects."
        },
        {
          role: "user",
          content: "Please provide your response in JSON format."
        }
      ],
      temperature: 0,
      max_tokens: 10,
      response_format: { type: "json_object" }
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