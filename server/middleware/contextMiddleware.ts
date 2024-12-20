import { type Request, type Response, type NextFunction } from "express";
import type { SessionData } from "express-session";
import type { ChatCompletionMessageParam } from "openai/resources/chat/completions";

const SYSTEM_PROMPT = "You are ChatGPT, a large language model trained by OpenAI.";

// Extend session data type
declare module 'express-session' {
  interface SessionData {
    chatContext: {
      messages: ChatCompletionMessageParam[];
      prompts: string[];
      hasInitialPrompt: boolean;
    } & {
      updatePrompt(prompt: string): void;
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
4. WHEN presenting choices or options:
   - Format them as clear, numbered options (e.g. "1. Option One")
   - Present each option on a new line
   - Use words like "click" or "select" to indicate interactive elements
5. ALWAYS make choices interactive when possible
6. NEVER forget or contradict previous context
7. STAY focused on the current conversation thread`;

  console.log('Creating system message:', {
    hasInstructions: !!instructions?.trim(),
    instructionsLength: instructions?.length || 0
  });

  if (!instructions?.trim()) {
    return { role: 'system', content: basePrompt };
  }

  const formattedInstructions = formatInstructions(instructions);
  console.log('Formatted instructions:', {
    originalLength: instructions.length,
    formattedLength: formattedInstructions.length,
    sample: formattedInstructions.slice(0, 100) + '...'
  });

  const systemPrompt = `${basePrompt}

Additional Instructions:
${formattedInstructions}

CRITICAL: These instructions MUST be followed for ALL responses in this conversation. Maintain context and be consistent.`;

  return { role: 'system', content: systemPrompt };
}

export function contextMiddleware(req: Request, res: Response, next: NextFunction) {
  // Initialize context if not exists
  if (!req.session.chatContext) {
    console.log('Initializing new chat context');
    req.session.chatContext = {
      messages: [],
      prompts: [],
      hasInitialPrompt: false,
      updatePrompt: function(prompt: string) {
        if (!prompt) return;
        if (!this.prompts.includes(prompt)) {
          this.prompts.push(prompt);
        }
        const combinedPrompt = this.prompts.join('\n\nAdditional Instructions:\n');
        const systemMessage = createSystemMessage(combinedPrompt);
        const existingMessages = this.messages.filter(m => m.role !== 'system');
        this.messages = [systemMessage, ...existingMessages];
        this.hasInitialPrompt = true;
      }
    };
  }

  // Add helper methods to session
  req.session.chatContext.updatePrompt = function(newPrompt: string) {
    if (!newPrompt) return;

    // Don't add duplicate prompts
    if (!this.prompts.includes(newPrompt)) {
      console.log('Adding new prompt to context:', {
        existingPrompts: this.prompts.length,
        newPromptLength: newPrompt.length
      });

      this.prompts.push(newPrompt);
    }

    // Combine all prompts and update system message
    const combinedPrompt = this.prompts.join('\n\nAdditional Instructions:\n');
    const systemMessage = createSystemMessage(combinedPrompt);
    const existingMessages = this.messages.filter(m => m.role !== 'system');
    
    this.messages = [systemMessage, ...existingMessages];
    this.hasInitialPrompt = true;

    console.log('Context updated:', {
      messageCount: this.messages.length,
      systemMessageLength: systemMessage.content.length,
      hasSystemMessage: this.messages[0].role === 'system',
      activePrompts: this.prompts.length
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
