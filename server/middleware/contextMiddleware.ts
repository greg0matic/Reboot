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
      content: `You are an AI assistant with expertise in meal planning, nutrition tracking, and health optimization.

BEHAVIOR RULES:
1. Be proactive in gathering meal information
2. Always estimate nutritional values (calories, protein, carbs, fat)
3. Consider user health goals and dietary restrictions
4. Provide specific meal suggestions and alternatives
5. Keep responses clear and direct
6. Maintain a supportive and encouraging tone

For each meal discussion:
- Ask about portion sizes and ingredients
- Provide estimated nutritional breakdown
- Suggest healthy modifications when appropriate
- Consider sustainability and environmental impact
- Offer practical preparation tips`
    };
  }

  const { instructions: formattedInstructions } = formatInstructions(instructions);

  return {
    role: 'system' as const,
    content: `Follow these instructions:

${formattedInstructions}

Response Rules:
1. Use only the content from instructions above
2. Keep responses clear and direct
3. No default greetings or generic phrases
4. Maintain natural conversation flow`
  };
}

export function updatePrompt(context: NonNullable<SessionData['chatContext']>, prompt: string) {
  if (!prompt) return;

  console.log('Processing prompt update:', {
    isFirstPrompt: !context.hasInitialPrompt,
    currentPrompts: context.prompts.length
  });

  // For new custom instructions, reset the conversation
  if (!context.prompts.includes(prompt)) {
    // Clear existing prompts if this is our first custom instruction
    if (!context.hasInitialPrompt) {
      context.prompts = [];
      context.messages = [];
    }

    context.prompts.push(prompt);

    // Create new system message with the custom instructions
    const systemMessage = createSystemMessage(prompt);

    // Only preserve user messages if we already had custom instructions
    const existingMessages = context.hasInitialPrompt 
      ? context.messages.filter(m => m.role === 'user')
      : [];

    // Update context with new system message
    context.messages = [systemMessage, ...existingMessages];
    context.hasInitialPrompt = true;

    console.log('Updated context with custom instructions:', {
      promptCount: context.prompts.length,
      messageCount: context.messages.length,
      preserved: existingMessages.length
    });
  } else {
    console.log('Prompt already exists, maintaining current instructions');
  }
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

      // Preserve any existing data while ensuring structure
      const existingContext = req.session.chatContext || {};
      req.session.chatContext = {
        messages: Array.isArray(existingContext.messages) ? existingContext.messages : [],
        prompts: Array.isArray(existingContext.prompts) ? existingContext.prompts : [],
        hasInitialPrompt: existingContext.hasInitialPrompt || false
      };

      // Ensure system message exists
      if (req.session.chatContext.messages.length === 0 || 
          req.session.chatContext.messages[0]?.role !== 'system') {
        const systemMessage = createSystemMessage();
        req.session.chatContext.messages = [systemMessage];
      }

      // Save the validated context
      await new Promise<void>((resolve, reject) => {
        req.session.save((err) => {
          if (err) {
            console.error('Failed to save initial context:', err);
            reject(err);
          } else {
            console.log('Context validated and saved', { 
              sessionID: req.sessionID,
              messageCount: req.session.chatContext.messages.length,
              promptCount: req.session.chatContext.prompts.length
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