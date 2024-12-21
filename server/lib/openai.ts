import OpenAI from "openai";

export const MODEL_VERSION = "gpt-4-0125-preview";
export const TIMEOUT = 30000; // 30 second timeout

// Shared OpenAI client instance
let openaiClient: OpenAI | null = null;

// Create or get the OpenAI client using the successful pattern from tests
export async function createOpenAIClient() {
  console.log('Starting OpenAI initialization...');
  
  try {
    // Return existing client if already initialized
    if (openaiClient) {
      return openaiClient;
    }

    // 1. Verify API key presence and format
    if (!process.env.OPENAI_API_KEY) {
      throw new Error('OpenAI API key is missing');
    }

    const apiKey = process.env.OPENAI_API_KEY.trim();
    if (!apiKey.startsWith('sk-')) {
      throw new Error('Invalid OpenAI API key format');
    }

    console.log('API Key validation:', {
      length: apiKey.length,
      format: apiKey.startsWith('sk-proj-') ? 'project key' : 'standard key',
      prefix: apiKey.substring(0, 8) + '...'
    });

    // 2. Initialize client with minimal config
    console.log('Initializing OpenAI client...');
    openaiClient = new OpenAI({
      apiKey: apiKey,
      timeout: TIMEOUT,
      maxRetries: 0 // No retries for consistent behavior
    });

    // 3. Verify client initialization
    if (!openaiClient) {
      throw new Error('Failed to initialize OpenAI client');
    }

    return openaiClient;
  } catch (error: any) {
    // Reset client on any initialization error
    openaiClient = null;
    console.error('OpenAI client initialization failed:', {
      error: error.message,
      name: error.name,
      stack: error.stack
    });
    throw error;
  }
}

export async function resetClient() {
  openaiClient = null;
}

export async function testConnection() {
  console.log('Starting OpenAI connection test...');
  
  try {
    const client = await createOpenAIClient();

    // 3. Make a simple API call
    console.log('Making test API call...');
    const completion = await client.chat.completions.create({
      model: MODEL_VERSION,
      messages: [{
        role: "user",
        content: "Say 'test' in one word to verify connection"
      }],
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

    // Reset client on connection failure
    await resetClient();

    return {
      success: false,
      error: error.message,
      details: error.response?.data || error
    };
  }
}
