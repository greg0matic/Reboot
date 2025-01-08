
export type MessageRole = "user" | "assistant";

export interface Bubble {
  text: string;
  type: string;
}

export interface Message {
  role: MessageRole;
  first_lines?: {
    version: string;
    text: string;
    tone: string;
  };
  bubble_answers?: { label: string; style?: string }[];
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

