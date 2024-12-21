import OpenAI from "openai";

export const MODEL_VERSION = "gpt-4-0125-preview";
export const TIMEOUT = 30000; // 30 second timeout

// Create a reusable OpenAI client factory with the successful pattern
export async function createOpenAIClient() {
  console.log('Starting OpenAI initialization...');
  
  if (!process.env.OPENAI_API_KEY) {
    throw new Error('OpenAI API key is missing');
  }

  const apiKey = process.env.OPENAI_API_KEY.trim();
  
  // Log key validation (safely)
  console.log('API Key validation:', {
    length: apiKey.length,
    format: apiKey.startsWith('sk-proj-') ? 'project key' : 'standard key',
    prefix: apiKey.substring(0, 8) + '...'
  });

  console.log('Initializing OpenAI client...');
  return new OpenAI({
    apiKey: apiKey,
    timeout: TIMEOUT,
    maxRetries: 0 // No retries for consistent behavior
  });
}

export async function testConnection() {
  console.log('Starting OpenAI connection test...');
  
  try {
    const client = await getOpenAIClient();
    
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

    console.log('Received response:', {
      id: completion.id,
      model: completion.model,
      content: completion.choices[0]?.message?.content,
      created: completion.created
    });

    return {
      success: true,
      model: completion.model,
      message: 'Connection successful',
      details: completion
    };
  } catch (error: any) {
    console.error('Connection test failed:', {
      name: error.name,
      message: error.message,
      status: error.status,
      code: error.code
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
      status: error.response?.status || 500,
      details: error.response?.data || error
    };
  }
}
