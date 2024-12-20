import { type Request, type Response, type NextFunction } from "express";
import type { SessionData } from "express-session";
import type { ChatCompletionMessageParam } from "openai/resources/chat";

const SYSTEM_PROMPT = "You are ChatGPT, a large language model trained by OpenAI.";

// Extend session data type
declare module 'express-session' {
  interface SessionData {
    chatContext: {
      messages: ChatCompletionMessageParam[];
      currentPrompt: string;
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

function createSystemMessage(instructions?: string): ChatCompletionMessageParam {
  const basePrompt = `${SYSTEM_PROMPT}

You MUST follow these core directives:
1. ALWAYS maintain consistent behavior throughout the entire conversation
2. ALWAYS acknowledge and incorporate previous context
3. BE direct and specific in your responses
4. NEVER forget or contradict previous context
5. STAY focused on the current conversation thread`;

  if (!instructions?.trim()) {
    return { role: 'system', content: basePrompt };
  }

  const systemPrompt = `${basePrompt}

Additional Instructions:
${formatInstructions(instructions)}

CRITICAL: These instructions MUST be followed for ALL responses in this conversation. Maintain context and be consistent.`;

  return { role: 'system', content: systemPrompt };
}

export function contextMiddleware(req: Request, res: Response, next: NextFunction) {
  // Initialize context if not exists
  if (!req.session.chatContext) {
    console.log('Initializing new chat context');
    req.session.chatContext = {
      messages: [],
      currentPrompt: '',
      hasInitialPrompt: false
    };
  }

  // Add helper methods to session
  req.session.chatContext.updatePrompt = function(newPrompt: string) {
    console.log('Updating chat context prompt:', {
      oldPrompt: this.currentPrompt?.length || 0,
      newPrompt: newPrompt?.length || 0
    });

    // Update system message
    const systemMessage = createSystemMessage(newPrompt);
    const existingMessages = this.messages.filter(m => m.role !== 'system');
    
    this.messages = [systemMessage, ...existingMessages];
    this.currentPrompt = newPrompt;
    this.hasInitialPrompt = true;

    console.log('Context updated:', {
      messageCount: this.messages.length,
      systemMessageLength: systemMessage.content.length,
      hasSystemMessage: this.messages[0].role === 'system'
    });
  };

  // Ensure context is saved
  const originalEnd = res.end;
  res.end = function(chunk?: any, encoding?: any, callback?: any) {
    if (req.session && typeof req.session.save === 'function') {
      req.session.save((err) => {
        if (err) console.error('Error saving session:', err);
        originalEnd.call(this, chunk, encoding, callback);
      });
    } else {
      originalEnd.call(this, chunk, encoding, callback);
    }
  };

  next();
}
