import OpenAI from "openai";

async function testOpenAIConnection() {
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
      timeout: 30000, // 30 seconds
      maxRetries: 0   // No retries for testing
    });

    // 3. Make a simple API call
    console.log('Making test API call...');
    const completion = await client.chat.completions.create({
      model: "gpt-4-0125-preview",
      messages: [
        {
          role: "system",
          content: "Respond with JSON containing { 'status': 'test' }"
        }
      ],
      temperature: 0,
      max_tokens: 10,
      response_format: { type: "json_object" }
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
