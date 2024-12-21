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

interface BubbleOption {
  text: string;
  value: string;
  context?: string;
  style?: string;
}

interface ContextInstruction {
  context: string;
  question: string;
  bubbles: BubbleOption[];
}

interface ParsedInstructions {
  contexts?: ContextInstruction[];
  greeting?: ContextInstruction;
  defaultContext?: string;
  [key: string]: any;
}

function formatInstructions(rawPrompt: string): { 
  instructions: string;
  greeting?: ContextInstruction;
  contexts?: ContextInstruction[];
  defaultContext?: string;
} {
  try {
    const parsed = JSON.parse(rawPrompt) as ParsedInstructions;
    if (typeof parsed === 'object') {
      console.log('Parsing structured instructions:', {
        hasContexts: !!parsed.contexts?.length,
        hasGreeting: !!parsed.greeting,
        defaultContext: parsed.defaultContext || 'none'
      });

      // Return structured format if valid
      if (parsed.contexts || parsed.greeting) {
        return {
          instructions: JSON.stringify(parsed, null, 2),
          greeting: parsed.greeting,
          contexts: parsed.contexts,
          defaultContext: parsed.defaultContext
        };
      }
    }
  } catch (e) {
    console.log('Using raw instructions format');
  }

  // Fallback for non-structured instructions
  return {
    instructions: rawPrompt
      .trim()
      .replace(/#+\s*.*?\n/g, '')
      .replace(/\d+\.\s*\*\*(.*?)\*\*:/g, '$1:')
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/^[-*]\d+\.\s+/gm, '')
      .replace(/::+/g, ':')
      .split('\n')
      .map(line => line.trim())
      .filter(line => line)
      .join('\n')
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

  const parsed = formatInstructions(instructions);
  
  let systemPrompt = `CRITICAL INSTRUCTION OVERRIDE:
${parsed.instructions}

CONTEXT HANDLING RULES:
1. For greeting messages like "hi" or "hello", use this exact response:
${parsed.greeting ? 
  `   Question: "${parsed.greeting.question}"
   Context: "${parsed.greeting.context}"
   Bubbles: ${JSON.stringify(parsed.greeting.bubbles, null, 2)}` : 
  '   [No greeting specified - wait for user input]'}

2. Available contexts:
${parsed.contexts ? 
  parsed.contexts.map(ctx => 
    `   "${ctx.context}":
     Question: "${ctx.question}"
     Bubbles: ${JSON.stringify(ctx.bubbles, null, 2)}`
  ).join('\n\n') : 
  '   [No contexts specified]'}

3. Default context: ${parsed.defaultContext || 'none'}

MANDATORY RESPONSE FORMAT:
1. Use EXACT questions and bubbles from the matching context
2. DO NOT create or modify bubbles
3. DO NOT add default greetings
4. Format responses as:
   - Question from matching context
   - Two newlines
   - Bubbles between markers:

---OPTIONS START---
{
  "bubbles": [Exact bubbles from matching context]
}
---OPTIONS END---

CRITICAL:
- NO custom greetings or behaviors
- ONLY use defined contexts and bubbles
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