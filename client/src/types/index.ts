export type MessageRole = "user" | "assistant";

export interface Bubble {
  text: string;
  type: string;
}

export interface AssistantMessage {
  role: 'assistant';
  first_lines?: {
    version: string;
    text: string;
    tone: string;
  };
  meal_metrics?: {
    type: string;
    data: {
      name: string;
      size: string;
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
  next_question?: string;
  bubble_answers?: { label: string; style?: string }[];
}

export interface UserMessage {
  role: 'user';
  content: string;
}

export type Message = AssistantMessage | UserMessage;

export interface PlanMetrics {
  calories: number;
  fat: number;
  protein: number;
  carbs: number;
}

export interface Plan {
  id: number;
  name: string;
  metrics: PlanMetrics;
  duration: number;
}