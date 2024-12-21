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

You MUST follow these core directives for EVERY response:
1. Start with your main message text
2. End EVERY message with 2-4 clickable options using EXACTLY this format:

---OPTIONS START---
bubble: "Option One Text"
bubble: "Option Two Text"
---OPTIONS END---

CRITICAL RULES:
- Always put your main message text FIRST
- ALWAYS end with options between the OPTIONS START/END markers
- Each bubble line MUST use this exact format:
  bubble: "Your Option Text"
- Never use any other format (no JSON, no special syntax)
- Keep options clear and concise
- Use proper English capitalization
- Use 2-4 options per response
- Include the markers exactly as shown:
  ---OPTIONS START---
  ---OPTIONS END---

Example response:
Here is my response text.

---OPTIONS START---
bubble: "Yes, that sounds good"
bubble: "No, let's try something else"
bubble: "I need more information"
---OPTIONS END---`;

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
    // Detailed session validation
    if (!req.session) {
      console.error('Session middleware error - no session object');
      return res.status(500).json({ error: 'Session middleware failure' });
    }

    // Initialize or validate chat context
    const initializeContext = async () => {
      if (!req.session.chatContext || !Array.isArray(req.session.chatContext.messages)) {
        console.log('Creating new chat context', { sessionID: req.sessionID });
        req.session.chatContext = {
          messages: [],
          prompts: [],
          hasInitialPrompt: false
        };

        // Force session save and wait for completion
        await new Promise<void>((resolve, reject) => {
          req.session.save((err) => {
            if (err) {
              console.error('Session save failed:', err);
              reject(err);
            } else {
              console.log('Session saved successfully', { sessionID: req.sessionID });
              resolve();
            }
          });
        });
      }
    };

    // Initialize context and handle errors
    await initializeContext();

    // Enhanced session persistence handler
    const originalEnd = res.end;
    res.end = async function(...args: any[]) {
      if (req.session) {
        try {
          await new Promise<void>((resolve, reject) => {
            req.session.save((err) => {
              if (err) {
                console.error('Failed to save session state:', {
                  error: err.message,
                  sessionID: req.sessionID,
                  hasContext: !!req.session.chatContext,
                  timestamp: new Date().toISOString()
                });
                reject(err);
              } else {
                console.log('Session state saved:', {
                  sessionID: req.sessionID,
                  hasContext: !!req.session.chatContext,
                  messageCount: req.session.chatContext?.messages?.length || 0,
                  timestamp: new Date().toISOString()
                });
                resolve();
              }
            });
          });
        } catch (err) {
          console.error('Session save failed:', err);
        }
      }
      
      return originalEnd.apply(res, args);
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