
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
