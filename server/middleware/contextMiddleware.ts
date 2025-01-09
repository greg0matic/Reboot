import { type Request, type Response, type NextFunction } from "express";
import type { SessionData } from "express-session";

declare module 'express-session' {
  interface SessionData {
    chatContext?: {
      messages: Array<{
        role: 'system' | 'user';
        content?: string;
      } | {
        role: 'assistant';
        first_lines: {
          version: string;
          text: string;
          tone: string;
        };
        meal_metrics?: {
          type: string;
          data: {
            name: string;
            description: string;
            metrics: {
              calories: number;
              fat_g: number;
              protein_g: number;
              carbs_g: number;
            };
            category: string;
          };
        };
        next_question?: {
          text: string;
        };
        bubble_answers?: {
          type: string;
          data?: {
            name: string;
            description: string;
            metrics: {
              calories: number;
              fat_g: number;
              protein_g: number;
              carbs_g: number;
            };
            context: {
              meal_type: string;
            };
          };
        }[];
      }>;
      prompts: string[];
      hasInitialPrompt: boolean;
    };
  }
}

function formatInstructions(rawPrompt: string | object): string {
  return typeof rawPrompt === 'string' ? rawPrompt : JSON.stringify(rawPrompt);
}

export function updatePrompt(context: NonNullable<SessionData['chatContext']>, prompt: string, isInitialRequest: boolean = false) {
  if (!prompt) return;

  console.log('Processing prompt update:', {
    isFirstPrompt: !context.hasInitialPrompt,
    currentPrompts: context.prompts.length
  });

  context.prompts = [prompt];
  context.hasInitialPrompt = true;
  context.messages = [{
    role: 'system',
    content: prompt
  }];
}

export function clearContext(context: NonNullable<SessionData['chatContext']>) {
  context.messages = [{
    role: 'system',
    content: ''
  }];
  context.prompts = [];
  context.hasInitialPrompt = false;
}

export async function contextMiddleware(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.session) {
      console.error('Session middleware error - no session object');
      return res.status(500).json({ error: 'Session middleware failure' });
    }

    if (!req.session.chatContext) {
      console.log('Initializing chat context', {
        sessionID: req.sessionID
      });

      req.session.chatContext = {
        messages: [{
          role: 'assistant',
          first_lines: {
            version: "unified 3",
            text: "I am a helpful meal tracking assistant",
            tone: "friendly"
          },
          meal_metrics: {
            type: "init",
            data: {
              name: "",
              description: "",
              metrics: {
                calories: 0,
                fat_g: 0,
                protein_g: 0,
                carbs_g: 0
              },
              category: ""
            }
          },
          next_question: {
            text: "What would you like to track today?"
          },
          bubble_answers: []
        }],
        prompts: [],
        hasInitialPrompt: false
      };

      await new Promise<void>((resolve, reject) => {
        req.session.save((err) => {
          if (err) {
            console.error('Failed to save initial context:', err);
            reject(err);
          } else {
            resolve();
          }
        });
      });
    }

    next();
  } catch (error) {
    console.error('Critical error in context middleware:', error);
    next(error);
  }
}