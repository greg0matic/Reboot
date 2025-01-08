import { type Request, type Response, type NextFunction } from "express";
import type { SessionData } from "express-session";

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
        content?: string;
      }>;
      prompts: string[];
      hasInitialPrompt: boolean;
    };
  }
}

export function clearContext(context: SessionData['chatContext']) {
  if (context) {
    context.messages = [];
    context.prompts = [];
    context.hasInitialPrompt = false;
  }
}

export function updatePrompt(context: SessionData['chatContext'], instructions: string) {
  if (context) {
    context.prompts = [instructions];
    context.messages = [];
    context.hasInitialPrompt = true;
  }
}

export function contextMiddleware(req: Request, res: Response, next: NextFunction) {
  console.log('Initializing chat context', { sessionID: req.sessionID });

  if (!req.session.chatContext) {
    req.session.chatContext = {
      messages: [],
      prompts: [],
      hasInitialPrompt: false
    };
  }

  next();
}