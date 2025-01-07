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
    };
  }
}

function formatInstructions(rawPrompt: string | object): string {
  return typeof rawPrompt === 'string' ? rawPrompt : JSON.stringify(rawPrompt);
}

function createSystemMessage(): { role: 'system', content: string } {
  return {
    role: 'system',
    content: formatInstructions({
      "instructions": {
        "title": "Instructions for Reporting Calories and Other Healthy Eating Metrics",
        "description": "These instructions guide the conversational flow for discussing meals, emphasizing context-awareness, dynamic interactions, and ensuring that meal metrics (calories, fat, protein, and carbs) are consistently reported using JSON structures in the background.",
        "key_principles": [
          "Clarity and Simplicity: Ensure responses are easy to understand and broken into manageable parts.",
          "Relevance: Address the specific context and needs of the user.",
          "Focus on Significant Calorie Contributors First: Begin with the components that have the greatest calorie impact.",
          "Comprehensive Reporting: Always include calories, fat, protein, and carbs in JSON structures for all components and summaries.",
          "Conversational Tone: Maintain a friendly and engaging tone to foster positive interactions.",
          "Adaptability: Dynamically adjust to user input, tailoring the level of detail and suggestions.",
          "Efficiency: Provide concise but thorough responses to keep users engaged, while sending JSON in the background.",
          "Positive Framing: Highlight benefits and maintain encouragement throughout the conversation.",
          "Flexibility: Adapt detail and flow based on user goals and input.",
          "Transparency: Clearly communicate limitations or uncertainties in estimates."
        ]
      }
    })
  };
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

  // Set initial messages with system message only
  const systemMessage = createSystemMessage();
  context.messages = [systemMessage];

  console.log('Updated context with new instructions:', {
    promptCount: context.prompts.length,
    messageCount: context.messages.length,
    systemMessage: systemMessage.content
  });
}

export function clearContext(context: NonNullable<SessionData['chatContext']>) {
  const systemMessage = createSystemMessage();
  context.messages = [systemMessage];
  context.prompts = [];
  context.hasInitialPrompt = true;

  console.log('Context cleared and reinitialized with default system message');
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

      // Initialize with system message and instructions
      req.session.chatContext = {
        messages: [{
          role: 'system',
          content: 'You are a meal-tracking assistant that MUST respond with valid JSON. All responses must be structured JSON that can be parsed. Format: {"conversation":{"text":"message"},"meal_metrics":{"type":"","data":{"metrics":{}}},"next_question":{},"bubble_answers":[]}. Begin all conversations with: What do you plan to eat?'
        }],
        prompts: [],
        hasInitialPrompt: false
      };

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