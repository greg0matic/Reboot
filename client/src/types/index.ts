
export type MessageRole = "user" | "assistant";

export interface Bubble {
  text: string;
  type: string;
}

export interface Message {
  role: MessageRole;
  content: string;
  bubbles?: Bubble[];
}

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

