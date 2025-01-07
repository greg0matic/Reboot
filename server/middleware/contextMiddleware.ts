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

function formatInstructions(rawPrompt: string | object): string {
  try {
    const parsed = typeof rawPrompt === 'string' ? JSON.parse(rawPrompt) : rawPrompt;

    if (typeof parsed === 'object' && parsed !== null) {
      // Log the parsed structure for debugging
      console.log('Parsed instruction structure:', {
        hasInstructions: !!parsed.instructions,
        type: typeof parsed.instructions,
        keys: Object.keys(parsed)
      });

      if (parsed.instructions) {
        const formatted = JSON.stringify(parsed.instructions, null, 2);
        // Validate the formatted JSON is parseable
        JSON.parse(formatted);
        return formatted;
      }

      const formatted = JSON.stringify(parsed, null, 2);
      // Validate the formatted JSON is parseable
      JSON.parse(formatted);
      return formatted;
    }

    console.warn('Instructions not in expected format:', typeof parsed);
    return String(rawPrompt);
  } catch (error) {
    console.error('Instructions parsing error:', error);
    throw new Error('Failed to parse instructions: ' + error.message);
  }
}

function createSystemMessage(): { role: 'system', content: string } {
  return {
    role: 'system',
    content: `You are a meal-tracking assistant. Begin all conversations with step_1 from the 'general_flow' instructions: 'What do you plan to eat?'. Follow the structured steps in the flow unless redirected by the user.`
  };
}

export function updatePrompt(context: NonNullable<SessionData['chatContext']>, prompt: string) {
  if (!prompt) return;

  console.log('Processing prompt update:', {
    isFirstPrompt: !context.hasInitialPrompt,
    currentPrompts: context.prompts.length
  });

  // Clear existing context completely
  context.prompts = [];
  context.messages = [];
  context.hasInitialPrompt = false;

  // Add new instruction
  context.prompts = [prompt];
  context.hasInitialPrompt = true;

  // Set initial messages with system message first, then instruction as assistant message
  const systemMessage = createSystemMessage();
  const instructions = formatInstructions(prompt);

  context.messages = [
    systemMessage,
    {
      role: 'assistant',
      content: instructions
    },
    {
      role: 'assistant',
      content: 'What do you plan to eat?'
    }
  ];

  console.log('Updated context with new instructions:', {
    promptCount: context.prompts.length,
    messageCount: context.messages.length,
    systemMessage: systemMessage.content,
    instructions: instructions
  });
}

export function clearContext(context: NonNullable<SessionData['chatContext']>) {
  context.messages = [];
  context.prompts = [];
  context.hasInitialPrompt = false;

  // Reinitialize with default system message
  const systemMessage = createSystemMessage();
  context.messages = [
    systemMessage,
    {
      role: 'assistant',
      content: 'What do you plan to eat?'
    }
  ];

  console.log('Context cleared and reinitialized with default system message');
}

export async function contextMiddleware(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.session) {
      console.error('Session middleware error - no session object');
      return res.status(500).json({ error: 'Session middleware failure' });
    }

    // Initialize or validate context with optimized system message handling
    if (!req.session.chatContext ||
        !Array.isArray(req.session.chatContext.messages) ||
        !Array.isArray(req.session.chatContext.prompts)) {

      console.log('Initializing chat context with system message', {
        sessionID: req.sessionID,
        existingContext: !!req.session.chatContext
      });

      // Create fresh context with system message
      const systemMessage = createSystemMessage();
      req.session.chatContext = {
        messages: [
          systemMessage,
          {
            role: 'assistant',
            content: 'What do you plan to eat?'
          }
        ],
        prompts: [],
        hasInitialPrompt: false
      };

      // Save the optimized context
      await new Promise<void>((resolve, reject) => {
        req.session.save((err) => {
          if (err) {
            console.error('Failed to save initial context:', err);
            reject(err);
          } else {
            console.log('Context saved', {
              sessionID: req.sessionID,
              messageCount: req.session.chatContext?.messages.length,
              promptCount: req.session.chatContext?.prompts.length
            });
            resolve();
          }
        });
      });
    }

    // Log context state for debugging
    console.log('Context state (pre-process):', {
      sessionID: req.sessionID,
      messageCount: req.session.chatContext.messages.length,
      promptCount: req.session.chatContext.prompts.length,
      hasSystemMessage: req.session.chatContext.messages[0]?.role === 'system',
      currentPrompt: req.session.chatContext.prompts[0]?.substring(0, 100),
      instructionVersion: JSON.parse(req.session.chatContext.prompts[0] || '{}')?.version || 'none'
    });

    next();
  } catch (error) {
    console.error('Critical error in context middleware:', error);
    next(error);
  }
}