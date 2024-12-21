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
      // Check for start property to handle custom entry points
      if (parsed.start) {
        console.log('Custom start point detected:', parsed.start);
        return typeof parsed.content === 'string' 
          ? parsed.content 
          : typeof parsed.instructions === 'string'
            ? parsed.instructions
            : rawPrompt;
      }
      
      // Handle nested content extraction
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
    // Use prompt as-is if not JSON, ensuring no default behavior interference
    console.log('Using raw instructions without modification');
  }

  // Clean formatting while preserving custom behavior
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
  
  // Only add new unique prompts and track if we're adding a new one
  const isNewPrompt = !context.prompts.includes(prompt);
  if (isNewPrompt) {
    context.prompts.push(prompt);
    
    // Create system message with all accumulated prompts
    const combinedPrompt = context.prompts.join('\n\nAdditional Instructions:\n');
    const systemMessage = createSystemMessage(combinedPrompt);
    
    // Carefully preserve existing conversation while updating system message
    const existingMessages = context.messages.filter(m => m.role !== 'system');
    context.messages = [systemMessage, ...existingMessages];
    context.hasInitialPrompt = true;
    
    console.log('Updated context with new prompt:', {
      promptCount: context.prompts.length,
      messageCount: context.messages.length,
      systemMessagePreview: systemMessage.content.slice(0, 100) + '...',
      existingMessagesPreserved: existingMessages.length
    });
  } else {
    console.log('Prompt already exists in context, skipping update');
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

    // Handle response completion
    const originalEnd = res.end;
    res.end = function(chunk?: any, encoding?: BufferEncoding, callback?: () => void) {
      // Save context state before ending response
      const saveContext = async () => {
        if (req.session && req.session.chatContext) {
          return new Promise<void>((resolve, reject) => {
            req.session.save((err) => {
              if (err) {
                console.error('Context save failed:', {
                  error: err.message,
                  sessionID: req.sessionID
                });
                reject(err);
              } else {
                console.log('Context saved successfully:', {
                  sessionID: req.sessionID,
                  messageCount: req.session.chatContext.messages.length
                });
                resolve();
              }
            });
          });
        }
      };

      // Execute save and end response
      saveContext()
        .then(() => {
          originalEnd.call(res, chunk, encoding, callback);
        })
        .catch((err) => {
          console.error('Final context save failed:', err);
          originalEnd.call(res, chunk, encoding, callback);
        });

      return res;
    };

    // Proceed with request
    next();
  } catch (error) {
    console.error('Critical error in context middleware:', error);
    next(error);
  }
}