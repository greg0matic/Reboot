import OpenAI from "openai";

export const MODEL_VERSION = "gpt-4-0125-preview";
export const TIMEOUT = 30000; // 30 second timeout
export const MAX_RETRIES = 2;

let openaiClient: OpenAI | null = null;

export async function initializeOpenAI() {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error('OpenAI API key is missing');
  }

  const apiKey = process.env.OPENAI_API_KEY.trim();
  
  if (!apiKey.match(/^sk-(test|live|proj)-[a-zA-Z0-9]{20,}/)) {
    throw new Error('Invalid OpenAI API key format');
  }

  try {
    openaiClient = new OpenAI({
      apiKey,
      timeout: TIMEOUT,
      maxRetries: MAX_RETRIES,
      defaultHeaders: {
        'OpenAI-Beta': 'assistants=v1'
      }
    });

    // Verify connection with a simple test
    const testResponse = await openaiClient.chat.completions.create({
      model: MODEL_VERSION,
      messages: [{ role: 'user', content: 'Test' }],
      temperature: 0,
      max_tokens: 1
    });

    if (!testResponse.choices?.[0]?.message?.content) {
      throw new Error('Invalid response from OpenAI');
    }

    return openaiClient;
  } catch (error: any) {
    console.error('OpenAI initialization failed:', {
      message: error.message,
      status: error.status,
      type: error.type
    });
    throw error;
  }
}

export async function getOpenAIClient() {
  if (!openaiClient) {
    await initializeOpenAI();
  }
  return openaiClient!;
}

export async function testConnection() {
  try {
    const client = await getOpenAIClient();
    const testResponse = await client.chat.completions.create({
      model: MODEL_VERSION,
      messages: [{ role: 'user', content: 'Test connection' }],
      temperature: 0,
      max_tokens: 1
    });

    return {
      success: true,
      model: testResponse.model,
      message: 'Connection successful',
      details: {
        content: testResponse.choices[0]?.message?.content,
        created: testResponse.created,
        usage: testResponse.usage
      }
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message,
      status: error.status || 500,
      details: error.response?.data?.error?.message || error.message
    };
  }
}
