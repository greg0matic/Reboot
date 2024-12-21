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
      customStartPoint?: string;
    };
  }
}

interface ParsedInstructions {
  start?: string;
  content?: string;
  instructions?: string;
  [key: string]: any;
}

function formatInstructions(rawPrompt: string): { 
  instructions: string; 
  startPoint?: string;
} {
  let instructions = rawPrompt;
  let startPoint: string | undefined;

  try {
    const parsed = JSON.parse(rawPrompt) as ParsedInstructions;
    if (typeof parsed === 'object') {
      if (parsed.start && typeof parsed.start === 'string') {
        console.log('Custom start point detected:', parsed.start);
        startPoint = parsed.start;
        
        if (parsed.content) {
          instructions = parsed.content;
        } else if (parsed.instructions) {
          instructions = parsed.instructions;
        }
      } else {
        // Extract nested content if no direct content/instructions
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
    }
  } catch {
    console.log('Using raw instructions without modification');
  }

  return {
    instructions: instructions
      .trim()
      .replace(/#+\s*.*?\n/g, '')
      .replace(/\d+\.\s*\*\*(.*?)\*\*:/g, '$1:')
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/^[-*]\d+\.\s+/gm, '')
      .replace(/::+/g, ':')
      .split('\n')
      .map(line => line.trim())
      .filter(line => line)
      .join('\n'),
    startPoint
  };
}

function createSystemMessage(instructions?: string) {
  if (!instructions?.trim()) {
    return {
      role: 'system' as const,
      content: `CRITICAL: Wait for user input. DO NOT send greetings or introductions.

Your responses must follow this format:
1. Main message (based on user input)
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
  const systemPrompt = `CRITICAL INSTRUCTION OVERRIDE:
${formattedInstructions}

MANDATORY RESPONSE FORMAT:
1. Follow ONLY the instructions above
2. DO NOT add any default greetings
3. Use this exact start point if specified: "${startPoint || ''}"
4. Format ALL responses with:
   - Message following instructions above
   - Two newlines
   - Options between markers:

---OPTIONS START---
{
  "bubbles": [
    {"text": "Option text", "value": "option_value", "style": "default"}
  ]
}
---OPTIONS END---

CRITICAL:
- NO default greetings or behaviors
- ONLY follow custom instructions
- Maintain conversation context`;

  return { role: 'system' as const, content: systemPrompt };
}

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
  
  console.log('Processing prompt update:', {
    isFirstPrompt: !context.hasInitialPrompt,
    currentPrompts: context.prompts.length
  });

  // Parse instructions to check for custom start point
  const { instructions: formattedInstructions, startPoint } = formatInstructions(prompt);
  
  // For new custom instructions, reset the conversation
  if (!context.prompts.includes(prompt)) {
    // Clear existing prompts if this is our first custom instruction
    if (!context.hasInitialPrompt) {
      context.prompts = [];
      context.messages = [];
    }
    
    context.prompts.push(prompt);
    context.customStartPoint = startPoint;
    
    // Create new system message with the custom instructions
    const systemMessage = createSystemMessage(formattedInstructions);
    
    // Only preserve user messages if we already had custom instructions
    const existingMessages = context.hasInitialPrompt 
      ? context.messages.filter(m => m.role === 'user')
      : [];
    
    // Update context with new system message
    context.messages = [systemMessage, ...existingMessages];
    context.hasInitialPrompt = true;
    
    console.log('Updated context with custom instructions:', {
      hasStartPoint: !!startPoint,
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