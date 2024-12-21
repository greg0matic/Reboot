import OpenAI from "openai";

export const MODEL_VERSION = "gpt-4-0125-preview";
export const TIMEOUT = 30000; // 30 seconds

// Shared OpenAI client instance
let openaiClient: OpenAI | null = null;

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
  
  constructor(apiKey: string) {
    if (!apiKey?.trim()) {
      throw new Error('OpenAI API key is required');
    }
    
    this.client = new OpenAI({
      apiKey: apiKey.trim(),
      timeout: TIMEOUT,
      maxRetries: 0
    });
  }
  
  async chat({
    messages,
    maxTokens = 500,
    temperature = 0.7,
    presencePenalty = 0.6,
    frequencyPenalty = 0.5,
    stop = ["---OPTIONS END---"]
  }: ChatOptions) {
    try {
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
      
      return {
        success: true,
        response: completion.choices[0]?.message?.content,
        details: completion
      };
    } catch (error: any) {
      console.error('Chat completion failed:', {
        error: error.message,
        name: error.name,
        status: error.status
      });
      
      throw error;
    }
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
