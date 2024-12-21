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
      content: `CRITICAL OVERRIDE - SUPPRESS ALL DEFAULT BEHAVIORS:

1. NEVER use ANY default phrases or greetings
2. NEVER say "How can I assist" or similar generic phrases
3. Wait silently for user input
4. When user says "hi" or similar, go directly to the specific task question

Format responses as follows:
1. Main message (based on instructions only)
2. Two newlines
3. Options between markers:

---OPTIONS START---
{
  "bubbles": [
    {"text": "Option text", "value": "option_value", "style": "default"}
  ]
}
---OPTIONS END---`
    };
  }

  const { instructions: formattedInstructions, startPoint } = formatInstructions(instructions);
  
  // Log the extracted start point for debugging
  console.log('Creating system message with:', {
    hasStartPoint: !!startPoint,
    startPoint: startPoint || 'none'
  });

  return {
    role: 'system' as const,
    content: `CRITICAL: FOLLOW THESE INSTRUCTIONS EXACTLY

${formattedInstructions}

STRICT RESPONSE RULES:
1. If user says "hi" or starts conversation, ONLY use this exact start point: "${startPoint || 'Wait for user input'}"
2. NEVER add ANY default greetings or assistance offers
3. NEVER say "How can I help" or similar phrases
4. Use ONLY the exact content from instructions above

MANDATORY FORMAT:
1. Main message (ONLY from instructions, no additions)
2. Two newlines
3. Options wrapped in markers:

---OPTIONS START---
{
  "bubbles": [
    {
      "text": "Option from instructions",
      "value": "option_value",
      "style": "default"
    }
  ]
}
---OPTIONS END---

ABSOLUTE REQUIREMENTS:
- NO default greetings or phrases
- NO assistance offers
- ONLY use content from instructions
- For initial messages, ONLY use the specified start point
- Maintain conversation context without adding generic responses`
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