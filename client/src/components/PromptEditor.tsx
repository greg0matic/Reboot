import { useCallback } from 'react';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import CodeMirror from '@uiw/react-codemirror';
import { markdown } from '@codemirror/lang-markdown';
import { vscodeDark } from '@uiw/codemirror-theme-vscode';
import { PromptTemplateLibrary } from './PromptTemplateLibrary';
import type { PromptTemplate } from '@/lib/defaultTemplates';

interface PromptEditorProps {
  value: string;
  onChange: (value: string) => void;
}

export function PromptEditor({ value, onChange }: PromptEditorProps) {
  const handleChange = useCallback((val: string) => {
    requestAnimationFrame(() => {
      onChange(val);
    });
  }, [onChange]);

  const handleTemplateSelect = (template: PromptTemplate) => {
    console.log('Applying template:', template);
    onChange(template.content);
  };

  return (
    <Card className="h-full rounded-none">
      <CardHeader>
        <CardTitle>ChatGPT Prompt Engineering</CardTitle>
        <CardDescription>
          Customize how the AI assistant behaves by editing the system prompt below.
          This prompt sets the context and behavior for all interactions.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <PromptTemplateLibrary
          onSelectTemplate={handleTemplateSelect}
          currentPrompt={value}
        />
        <CodeMirror
          value={value}
          height="calc(100vh - 300px)"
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
