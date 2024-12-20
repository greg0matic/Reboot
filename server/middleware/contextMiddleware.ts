import { type Request, type Response, type NextFunction } from "express";
import type { SessionData } from "express-session";

const SYSTEM_PROMPT = "You are ChatGPT, a large language model trained by OpenAI.";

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

function formatInstructions(rawPrompt: string): string {
  let instructions = rawPrompt;
  try {
    const parsed = JSON.parse(rawPrompt);
    if (typeof parsed === 'object') {
      const extractContent = (obj: any): string => {
        if (typeof obj === 'string') return obj;
        if (Array.isArray(obj)) return obj.map(extractContent).join('\n');
        if (typeof obj === 'object') {
          return Object.values(obj).map(val => extractContent(val)).join('\n');
        }
        return String(obj);
      };
      instructions = extractContent(parsed);
    }
  } catch {
    // Use prompt as-is if not JSON
  }

  return instructions
    .trim()
    .replace(/#+\s*.*?\n/g, '')
    .replace(/\d+\.\s*\*\*(.*?)\*\*:/g, '$1:')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/^[-*]\d+\.\s+/gm, '')
    .replace(/::+/g, ':')
    .split('\n')
    .map(line => line.trim())
    .filter(line => line)
    .join('\n');
}

function createSystemMessage(instructions?: string) {
  const basePrompt = `${SYSTEM_PROMPT}

You MUST follow these core directives:
1. ALWAYS maintain consistent behavior throughout the entire conversation
2. ALWAYS acknowledge and incorporate previous context
3. BE direct and specific in your responses
4. WHEN presenting choices or options:
   - Format each option as "bubble: '[option text]'"
   - Present each option on a new line
   - Always provide 2-4 relevant options when possible
5. ALWAYS make choices interactive using the bubble format
6. NEVER forget or contradict previous context
7. STAY focused on the current conversation thread`;

  if (!instructions?.trim()) {
    return { role: 'system' as const, content: basePrompt };
  }

  const formattedInstructions = formatInstructions(instructions);
  const systemPrompt = `${basePrompt}

Additional Instructions:
${formattedInstructions}

CRITICAL: These instructions MUST be followed for ALL responses in this conversation. Maintain context and be consistent.`;

  return { role: 'system' as const, content: systemPrompt };
}

export function updatePrompt(context: NonNullable<SessionData['chatContext']>, prompt: string) {
  if (!prompt) return;
  
  if (!context.prompts.includes(prompt)) {
    context.prompts.push(prompt);
  }
  
  const combinedPrompt = context.prompts.join('\n\nAdditional Instructions:\n');
  const systemMessage = createSystemMessage(combinedPrompt);
  const existingMessages = context.messages.filter(m => m.role !== 'system');
  context.messages = [systemMessage, ...existingMessages];
  context.hasInitialPrompt = true;
}

export function contextMiddleware(req: Request, res: Response, next: NextFunction) {
  try {
    // Initialize or reset context if needed
    if (!req.session.chatContext || req.session.chatContext.messages === undefined) {
      console.log('Initializing new chat context');
      req.session.chatContext = {
        messages: [],
        prompts: [],
        hasInitialPrompt: false
      };
      
      // Save the initialized session
      if (typeof req.session.save === 'function') {
        req.session.save((err) => {
          if (err) {
            console.error('Error saving initialized session:', err);
          }
        });
      }
    }

    // Log current session state
    console.log('Session state:', {
      hasContext: !!req.session.chatContext,
      messageCount: req.session.chatContext?.messages?.length || 0,
      promptCount: req.session.chatContext?.prompts?.length || 0
    });

    next();
  } catch (error) {
    console.error('Error in context middleware:', error);
    next(error);
  }
}
