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
   - Format your response with a "bubbles" JSON object at the end of your message, like this:
     {"bubbles": [{"label": "Option 1", "value": "Option 1", "style": "default"}, {"label": "Option 2", "value": "Option 2", "style": "default"}]}
    - Always provide 2-4 relevant options when possible
    - The "style" field should be "default" for standard blue styling
 5. ALWAYS make choices interactive by including a bubbles array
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
  
  // Only add new unique prompts
  if (!context.prompts.includes(prompt)) {
    context.prompts.push(prompt);
    
    // Create system message with all accumulated prompts
    const combinedPrompt = context.prompts.join('\n\nAdditional Instructions:\n');
    const systemMessage = { role: 'system' as const, content: formatInstructions(combinedPrompt) };
    
    // Preserve existing conversation while updating system message
    if (context.messages.length > 0) {
      const existingMessages = context.messages.filter(m => m.role !== 'system');
      context.messages = [systemMessage, ...existingMessages];
    } else {
      context.messages = [systemMessage];
    }
    
    context.hasInitialPrompt = true;
    
    console.log('Updated context with new prompt:', {
      promptCount: context.prompts.length,
      messageCount: context.messages.length,
      systemMessagePreview: systemMessage.content.slice(0, 100) + '...'
    });
  }
}

export function contextMiddleware(req: Request, res: Response, next: NextFunction) {
  try {
    // Always ensure session exists
    if (!req.session) {
      console.error('No session found in request');
      return res.status(500).json({ error: 'Session not initialized' });
    }

    // Initialize chat context with proper error handling
    if (!req.session.chatContext || !Array.isArray(req.session.chatContext.messages)) {
      console.log('Initializing new chat context');
      req.session.chatContext = {
        messages: [],
        prompts: [],
        hasInitialPrompt: false
      };

      // Immediately save the session
      req.session.save((err) => {
        if (err) {
          console.error('Failed to save initialized session:', err);
          return next(err);
        }
        console.log('New chat context saved successfully');
      });
    }

    // Add session persistence handler
    const originalEnd = res.end;
    res.end = function(...args: any[]) {
      if (req.session && req.session.chatContext) {
        req.session.save((err) => {
          if (err) {
            console.error('Failed to save session at response end:', err);
          }
          originalEnd.apply(res, args);
        });
      } else {
        originalEnd.apply(res, args);
      }
    };

    // Log detailed session state
    console.log('Session state:', {
      id: req.sessionID,
      hasContext: !!req.session.chatContext,
      messageCount: req.session.chatContext?.messages?.length || 0,
      promptCount: req.session.chatContext?.prompts?.length || 0,
      timestamp: new Date().toISOString(),
      hasSystemMessage: req.session.chatContext?.messages?.[0]?.role === 'system',
      systemMessageLength: req.session.chatContext?.messages?.[0]?.content?.length || 0,
      activePrompts: req.session.chatContext?.prompts || [],
      lastMessages: req.session.chatContext?.messages?.slice(-2) || []
    });

    next();
  } catch (error) {
    console.error('Critical error in context middleware:', error);
    next(error);
  }
}