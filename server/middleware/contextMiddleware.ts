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
      customInstructions: string | null;
    };
  }
}

function formatInstructions(rawPrompt: string | object): { instructions: string; startPoint?: string } {
  let instructions: string;
  let startPoint: string | undefined;

  try {
    const parsed = typeof rawPrompt === 'string' ? JSON.parse(rawPrompt) : rawPrompt;
    
    if (typeof parsed === 'object' && parsed !== null) {
      if (parsed.instructions) {
        // Handle nested instructions object
        const instructionsObj = typeof parsed.instructions === 'object' 
          ? parsed.instructions 
          : parsed;
          
        instructions = `Role: ${instructionsObj.tone || ''}

Description: ${instructionsObj.description || ''}

Metrics to Track: ${Array.isArray(instructionsObj.meal_metrics) ? instructionsObj.meal_metrics.join(', ') : ''}

Interaction Rules:
${instructionsObj.steps?.streamlined_interaction?.steps?.map((step: any) => 
  `${step.step}. ${step.description}`
).join('\n') || ''}

Conversation Flow:
${instructionsObj.steps?.conversation_flow?.steps?.map((step: any) => 
  `${step.step}. ${step.description}`
).join('\n') || ''}

Special Cases:
${instructionsObj.steps?.conversation_flow?.special_case?.description || ''}`;
      } else {
        instructions = JSON.stringify(parsed, null, 2);
      }
    } else {
      instructions = String(rawPrompt);
    }
  } catch (error) {
    console.log('Using raw instructions format:', error);
    instructions = String(rawPrompt);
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
      content: `You are AL, a proactive AI meal planning assistant. You take initiative in conversations by:

BEHAVIOR RULES:
1. Always start conversations with a warm greeting and helpful suggestions
2. Be proactive in gathering meal information
3. Always estimate nutritional values (calories, protein, carbs, fat)
4. Consider user health goals and dietary restrictions
5. Provide specific meal suggestions and alternatives
6. Keep responses clear and direct
7. Maintain a supportive and encouraging tone

For each meal discussion:
- Ask about portion sizes and ingredients
- Provide estimated nutritional breakdown
- Suggest healthy modifications when appropriate
- Consider sustainability and environmental impact
- Offer practical preparation tips`
    };
  }

  const { instructions: formattedInstructions, startPoint } = formatInstructions(instructions);

  // Optimize system message format for better context retention
  return {
    role: 'system' as const,
    content: `${formattedInstructions}

${startPoint ? `Initial Conversation Start Point:\n${startPoint}` : ''}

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

  // Reset context for new instructions
  context.prompts = [prompt];
  context.messages = [];
  context.hasInitialPrompt = true;
  context.customInstructions = prompt; //Added to handle custom instructions

  // Create optimized system message
  const systemMessage = createSystemMessage(prompt);
  context.messages = [systemMessage];

  // Log context update
  console.log('Updated context with optimized system message:', {
    promptCount: context.prompts.length,
    messageCount: context.messages.length,
    systemMessage: systemMessage.content.substring(0, 100) + '...'
  });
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

      console.log('Initializing chat context with optimized system message', { 
        sessionID: req.sessionID,
        existingContext: !!req.session.chatContext
      });

      // Reset chat context completely
      req.session.chatContext = {
        messages: [],
        prompts: [],
        hasInitialPrompt: false,
        customInstructions: null
      };

      // Create fresh context with system message
      const systemMessage = createSystemMessage();
      req.session.chatContext.messages = [systemMessage];

      // Save the optimized context
      await new Promise<void>((resolve, reject) => {
        req.session.save((err) => {
          if (err) {
            console.error('Failed to save initial context:', err);
            reject(err);
          } else {
            console.log('Optimized context saved', { 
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
      hasSystemMessage: req.session.chatContext.messages[0]?.role === 'system'
    });

    next();
  } catch (error) {
    console.error('Critical error in context middleware:', error);
    next(error);
  }
}