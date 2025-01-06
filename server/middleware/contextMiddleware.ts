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
      if (parsed.instructions) {
        const instructionsObj = parsed.instructions;

        // Preserve key principles as a bulleted list
        const principles = Array.isArray(instructionsObj.key_principles) 
          ? '• ' + instructionsObj.key_principles.join('\n• ')
          : '';

        // Format the meal taxonomy if present
        const mealTaxonomy = instructionsObj.meal_taxonomy 
          ? Object.entries(instructionsObj.meal_taxonomy)
              .map(([key, value]) => `${key}: ${value}`)
              .join('\n')
          : '';

        // Format the general flow steps
        const generalFlow = instructionsObj.general_flow 
          ? Object.entries(instructionsObj.general_flow)
              .map(([step, details]: [string, any]) => {
                if (typeof details === 'object' && details !== null) {
                  return `${step}:\n${details.prompt || ''}\n${details.details || ''}`;
                }
                return `${step}: ${details}`;
              })
              .join('\n\n')
          : '';

        // Format special cases if present
        const specialCases = instructionsObj.special_cases 
          ? Object.entries(instructionsObj.special_cases)
              .map(([case_type, details]: [string, any]) => {
                const handling = details.handling || '';
                const example = details.example 
                  ? `\nExample:\nUser: ${details.example.user_input}\nResponse: ${details.example.assistant_response}`
                  : '';
                return `${case_type}:\n${handling}${example}`;
              })
              .join('\n\n')
          : '';

        return `
Title: ${instructionsObj.title || ''}

Description: ${instructionsObj.description || ''}

Key Principles:
${principles}

Meal Taxonomy:
${mealTaxonomy}

General Flow:
${generalFlow}

Special Cases:
${specialCases}
`.trim();
      }
      return JSON.stringify(parsed, null, 2);
    }
    return String(rawPrompt);
  } catch (error) {
    console.log('Using raw instructions format:', error);
    return String(rawPrompt);
  }
}

function createSystemMessage(instructions?: string): { role: 'system', content: string } {
  if (!instructions?.trim()) {
    return {
      role: 'system',
      content: `You are a meal-tracking assistant. Begin all conversations with step_1 from the 'general_flow' instructions: 'What do you plan to eat?'. Follow the structured steps in the flow unless redirected by the user.`
    };
  }

  const formattedInstructions = formatInstructions(instructions);

  return {
    role: 'system',
    content: formattedInstructions + `

Response Rules:
1. Always begin with step_1: Ask "What do you plan to eat?"
2. Follow the conversation flow steps in order
3. Keep responses clear and direct
4. Focus on gathering meal information systematically
5. Maintain natural conversation flow while following instructions`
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

  // Create optimized system message
  const systemMessage = createSystemMessage(prompt);
  context.messages = [systemMessage];

  // Log context update
  console.log('Updated context with new instructions:', {
    promptCount: context.prompts.length,
    messageCount: context.messages.length,
    systemMessage: systemMessage.content.substring(0, 100) + '...'
  });
}

export function clearContext(context: NonNullable<SessionData['chatContext']>) {
  context.messages = [];
  context.prompts = [];
  context.hasInitialPrompt = false;

  // Reinitialize with default system message
  const systemMessage = createSystemMessage();
  context.messages = [systemMessage];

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

      console.log('Initializing chat context with optimized system message', {
        sessionID: req.sessionID,
        existingContext: !!req.session.chatContext
      });

      // Create fresh context with system message
      const systemMessage = createSystemMessage();
      req.session.chatContext = {
        messages: [systemMessage],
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