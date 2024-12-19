import { useCallback } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import CodeMirror from '@uiw/react-codemirror';
import { javascript } from '@codemirror/lang-javascript';
import { vscodeDark } from '@uiw/codemirror-theme-vscode';

interface PromptEditorProps {
  value: string;
  onChange: (value: string) => void;
}

export function PromptEditor({ value, onChange }: PromptEditorProps) {
  const handleChange = useCallback((val: string) => {
    onChange(val);
  }, [onChange]);

  return (
    <Card className="h-full rounded-none">
      <CardHeader>
        <CardTitle>Prompt Engineering</CardTitle>
      </CardHeader>
      <CardContent>
        <CodeMirror
          value={value}
          height="calc(100vh - 100px)"
          theme={vscodeDark}
          extensions={[javascript()]}
          onChange={handleChange}
          className="border rounded-md"
        />
      </CardContent>
    </Card>
  );
}
