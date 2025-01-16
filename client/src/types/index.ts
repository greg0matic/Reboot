import {MealResponse} from "../../../shared/schema";

export type MessageRole = "user" | "assistant";

export interface Bubble {
  text: string;
  type: string;
}

export interface AssistantMessage {
  role: 'assistant';
  conversation_response: {
    text: string;
  };
  next_question?: {
    text: string;
    explanation: string;
    taxonomy: string;
  };
  bubble_answers: string[];
  meal_metrics?: {
    type: string;
    data: {
      name: string;
      metrics: {
        calories: number;
        fat_g: number;
        protein_g: number;
        carbs_g: number;
      };
    };
  };
}

export interface UserMessage {
  role: 'user';
  content: string;
}

export type Message = AssistantMessage | UserMessage | MealResponse;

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