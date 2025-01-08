import { type Request, type Response, type NextFunction } from "express";
import type { SessionData } from "express-session";

// Extend session data type
declare module 'express-session' {
  interface SessionData {
    chatContext?: {
      messages: Array<{
        role: 'system' | 'user' | 'assistant';
        first_lines?: {
          version: string;
          text: string;
          tone: string;
        };
      }>;
      prompts: string[];
      hasInitialPrompt: boolean;
    };
  }
}

function formatInstructions(rawPrompt: string | object): string {
  return typeof rawPrompt === 'string' ? rawPrompt : JSON.stringify(rawPrompt);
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

  // Set initial messages with provided prompt as system message and a simple greeting
  context.messages = [{
    role: 'system',
    first_lines: {
      version: 'unified 3',
      text: prompt,
      tone: 'system'
    }
  }, {
    role: 'assistant',
    first_lines: {
      version: 'unified 3',
      text: 'Hi',
      tone: 'assistant'
    }
  }];

  console.log('Updated context with new instructions:', {
    promptCount: context.prompts.length,
    messageCount: context.messages.length,
    systemMessage: prompt
  });
}

export function clearContext(context: NonNullable<SessionData['chatContext']>) {
  context.messages = [{
    role: 'system',
    first_lines: {
      version: 'unified 3',
      text: '',
      tone: 'system'
    }
  }];
  context.prompts = [];
  context.hasInitialPrompt = true;

  console.log('Context cleared and reinitialized with empty system message');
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

      console.log('Initializing chat context with system message', {
        sessionID: req.sessionID,
        existingContext: !!req.session.chatContext
      });

      // Initialize with system message or use existing instructions
      let instructions = req.session.chatContext?.prompts[0];

      if (req.path === '/api/chat/instructions') {
        if (!req.body?.instructions) {
          return res.status(400).json({ error: 'Instructions are required' });
        }
        instructions = req.body.instructions;
      }

      req.session.chatContext = {
        messages: [
          {
            role: 'system',
            first_lines: {
              version: 'unified 3',
              text: instructions || '', //createSystemMessage().content,
              tone: 'system'
            }
          }
        ],
        prompts: instructions ? [instructions] : [],
        hasInitialPrompt: !!instructions
      };

      console.log('Initialized context with instructions:', {
        hasInstructions: !!instructions,
        instructionLength: instructions?.length,
        sessionID: req.sessionID
      });

      // Save the optimized context
      await new Promise<void>((resolve, reject) => {
        req.session.save((err) => {
          if (err) {
            console.error('Failed to save initial context:', err);
            reject(err);
          } else {
            console.log('Context saved', {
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
      hasSystemMessage: req.session.chatContext.messages[0]?.role === 'system',
      currentPrompt: req.session.chatContext.prompts[0]?.substring(0, 100)
    });

    next();
  } catch (error) {
    console.error('Critical error in context middleware:', error);
    next(error);
  }
}