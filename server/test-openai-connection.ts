
import OpenAI from "openai";
import { MODEL_VERSION, TIMEOUT } from './lib/openai';

async function testOpenAIConnection() {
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

// Run the test
console.log('='.repeat(50));
console.log('OpenAI Connection Test');
console.log('='.repeat(50));

testOpenAIConnection()
  .then(result => {
    console.log('\nTest result:', result);
    process.exit(result.success ? 0 : 1);
  })
  .catch(error => {
    console.error('\nUnexpected error:', error);
    process.exit(1);
  });
