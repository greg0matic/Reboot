import { useCallback } from 'react';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import CodeMirror from '@uiw/react-codemirror';
import { markdown } from '@codemirror/lang-markdown';
import { vscodeDark } from '@uiw/codemirror-theme-vscode';

interface PromptEditorProps {
  value: string;
  onChange: (value: string) => void;
}

const DEFAULT_PROMPT = `You are an AI assistant helping users with their mobile app.

Key Instructions:
- Be concise and clear in your responses
- Focus on providing actionable information
- Maintain a helpful and professional tone

Context:
The user is interacting with a mobile app simulation. Your responses should be formatted appropriately for the mobile interface.

Example interaction style:
User: How do I navigate the app?
Assistant: The main navigation is at the bottom of the screen. You can tap the icons to switch between different sections:
- Home 🏠
- Search 🔍
- Profile 👤`;

export function PromptEditor({ value, onChange }: PromptEditorProps) {
  const handleChange = useCallback((val: string) => {
    onChange(val);
  }, [onChange]);

  return (
    <Card className="h-full rounded-none">
      <CardHeader>
        <CardTitle>ChatGPT Prompt Engineering</CardTitle>
        <CardDescription>
          Customize how the AI assistant behaves by editing the system prompt below.
          This prompt sets the context and behavior for all interactions.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <CodeMirror
          value={value || DEFAULT_PROMPT}
          height="calc(100vh - 140px)"
          theme={vscodeDark}
          extensions={[markdown()]}
          onChange={handleChange}
          className="border rounded-md"
          placeholder="Enter your system prompt here..."
        />
      </CardContent>
    </Card>
  );
}
