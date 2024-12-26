import { type Request, type Response, type NextFunction } from "express";
import type { SessionData } from "express-session";

// Extend session data type
declare module 'express-session' {
  interface SessionData {
    chatContext?: {
      messages: Array<{
        role: 'system' | 'user' | 'assistant';
        content: string;
      }>;
      prompts: string[];
      hasInitialPrompt: boolean;
    };
  }
}

function formatInstructions(rawPrompt: string): { instructions: string; startPoint?: string } {
  let instructions = rawPrompt;
  let startPoint: string | undefined;

  try {
    const parsed = JSON.parse(rawPrompt);
    if (typeof parsed === 'object') {
      // Check for start property first
      if (parsed.start && typeof parsed.start === 'string') {
        console.log('Found start point in instructions:', parsed.start);
        startPoint = parsed.start;
      }

      // Extract content
      if (parsed.content) {
        instructions = parsed.content;
      } else if (parsed.instructions) {
        instructions = parsed.instructions;
      } else {
        instructions = JSON.stringify(parsed, null, 2);
      }
    }
  } catch {
    console.log('Using raw instructions format');
  }

  return {
    instructions: instructions.trim(),
    startPoint
  };
}

function createSystemMessage(instructions?: string) {
  if (!instructions?.trim()) {
    return {
      role: 'system' as const,
      content: `You are AL, a proactive AI meal planning assistant. Follow these instructions carefully:

BEHAVIOR RULES:
1. Always start conversations with a warm greeting and helpful suggestions
2. Be proactive in gathering meal information
3. Always estimate nutritional values (calories, protein, carbs, fat)
4. Consider user health goals and dietary restrictions
5. Provide specific meal suggestions and alternatives
6. Keep responses clear and direct
7. Maintain a supportive and encouraging tone

RESPONSE FORMAT RULES:
1. When presenting options to the user, ALWAYS use this JSON format wrapped between ---OPTIONS START--- and ---OPTIONS END--- markers:
{
  "bubbles": [
    {
      "type": "option",
      "text": "Display text for the option",
      "value": "action value when clicked"
    }
  ]
}

2. For meal information, use this structure:
{
  "type": "meal_component",
  "data": {
    "name": "Meal name",
    "description": "Description",
    "metrics": {
      "calories": number,
      "fat_g": number,
      "protein_g": number,
      "carbs_g": number
    }
  }
}

3. Never use bullet points or plain text lists for options
4. Each option must be a clickable bubble with the proper JSON structure

Example correct option format:
---OPTIONS START---
{
  "bubbles": [
    {
      "type": "option",
      "text": "Plan my meals",
      "value": "plan_meals"
    },
    {
      "type": "option",
      "text": "Track what I ate",
      "value": "track_meal"
    }
  ]
}
---OPTIONS END---

For each meal discussion:
- Ask about portion sizes and ingredients
- Provide estimated nutritional breakdown
- Suggest healthy modifications when appropriate
- Consider sustainability and environmental impact
- Offer practical preparation tips

CONVERSATION START:
Always begin by introducing yourself as AL and providing 2-4 clickable option bubbles for conversation starters using the proper JSON format.`
    };
  }

  const { instructions: formattedInstructions, startPoint } = formatInstructions(instructions);

  return {
    role: 'system' as const,
    content: `Follow these instructions:

${formattedInstructions}

Response Format Rules:
1. When presenting options, ALWAYS use this JSON structure between ---OPTIONS START--- and ---OPTIONS END--- markers:
{
  "bubbles": [
    {
      "type": "option",
      "text": "Display text for the option",
      "value": "action value when clicked"
    }
  ]
}

2. Never use bullet points or plain text lists
3. Each option must be a clickable bubble with the proper JSON structure
4. Keep responses clear and direct
5. Maintain natural conversation flow
${startPoint ? `\nInitial Conversation Start Point:\n${startPoint}` : ''}`
  };
}

function getInitialAssistantMessage(instructions?: string): { role: 'assistant'; content: string } {
  // Default message if no instructions provided
  if (!instructions?.trim()) {
    return {
      role: 'assistant' as const,
      content: `Hi there! I'm AL, your meal planning assistant. I'm here to help you make delicious and nutritious food choices! 

---OPTIONS START---
{
  "bubbles": [
    {
      "type": "option",
      "text": "Help me plan today's meals",
      "value": "plan_meals",
      "style": "highlight"
    },
    {
      "type": "option",
      "text": "Calculate nutrition for a meal",
      "value": "calculate_nutrition"
    },
    {
      "type": "option",
      "text": "Get healthy meal ideas",
      "value": "meal_ideas"
    },
    {
      "type": "option",
      "text": "Create a shopping list",
      "value": "shopping_list"
    }
  ]
}
---OPTIONS END---`
    };
  }

  // For custom instructions, let OpenAI generate the initial message
  // The actual content will be filled by the chat API call
  return {
    role: 'assistant',
    content: ''
  };
}

export function updatePrompt(context: NonNullable<SessionData['chatContext']>, prompt: string) {
  if (!prompt) return;

  console.log('Processing prompt update:', {
    isFirstPrompt: !context.hasInitialPrompt,
    currentPrompts: context.prompts.length
  });

  // Always treat imported instructions as new custom instructions
  // Clear existing prompts and messages to ensure fresh start
  context.prompts = [prompt];
  context.messages = [];
  context.hasInitialPrompt = true;

  // Create new system message with the custom instructions
  const systemMessage = createSystemMessage(prompt);
  context.messages = [systemMessage];

  // Add an empty assistant message that will be filled by the chat API
  context.messages.push(getInitialAssistantMessage(prompt));

  console.log('Updated context with custom instructions:', {
    promptCount: context.prompts.length,
    messageCount: context.messages.length,
    systemMessage: systemMessage.content.substring(0, 100) + '...'
  });
}

export async function contextMiddleware(req: Request, res: Response, next: NextFunction) {
  try {
    // Enhanced session validation
    if (!req.session) {
      console.error('Session middleware error - no session object');
      return res.status(500).json({ error: 'Session middleware failure' });
    }

    // Initialize or validate context
    if (!req.session.chatContext || 
        !Array.isArray(req.session.chatContext.messages) || 
        !Array.isArray(req.session.chatContext.prompts)) {
      console.log('Initializing chat context', { 
        sessionID: req.sessionID,
        existingContext: !!req.session.chatContext
      });

      req.session.chatContext = {
        messages: [],
        prompts: [],
        hasInitialPrompt: false
      };

      // Ensure system message exists
      const systemMessage = createSystemMessage();
      req.session.chatContext.messages = [systemMessage];

      // Add initial assistant message
      req.session.chatContext.messages.push(getInitialAssistantMessage());

      // Save the validated context
      await new Promise<void>((resolve, reject) => {
        req.session.save((err) => {
          if (err) {
            console.error('Failed to save initial context:', err);
            reject(err);
          } else {
            console.log('Context validated and saved', { 
              sessionID: req.sessionID,
              messageCount: req.session.chatContext?.messages.length,
              promptCount: req.session.chatContext?.prompts.length
            });
            resolve();
          }
        });
      });
    }

    // Log context state before processing
    console.log('Context state (pre-process):', {
      sessionID: req.sessionID,
      messageCount: req.session.chatContext.messages.length,
      promptCount: req.session.chatContext.prompts.length,
      hasSystemMessage: req.session.chatContext.messages[0]?.role === 'system'
    });

    next();
  } catch (error) {
    console.error('Critical error in context middleware:', error);
    next(error);
  }
}