import { useCallback } from 'react';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import CodeMirror from '@uiw/react-codemirror';
import { markdown } from '@codemirror/lang-markdown';
import { vscodeDark } from '@uiw/codemirror-theme-vscode';
import { Save } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useMutation } from '@tanstack/react-query';

interface PromptEditorProps {
  value: string;
  onChange: (value: string) => void;
}

export function PromptEditor({ value, onChange }: PromptEditorProps) {
  const { toast } = useToast();

  const handleChange = useCallback((val: string) => {
    requestAnimationFrame(() => {
      onChange(val);
    });
  }, [onChange]);

  // Update mutation to send instructions directly to chat context
  const saveTemplate = useMutation({
    mutationFn: async () => {
      // First send to chat context to apply instructions
      const chatResponse = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: "Apply these instructions",
          prompt: value, // This will update the system message
        }),
      });

      if (!chatResponse.ok) {
        throw new Error('Failed to apply instructions to chat');
      }

      // Then save to templates
      const templateResponse = await fetch('/api/templates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: Date.now().toString(), // Generate a unique ID
          name: 'Custom Instructions',
          description: 'Saved custom instructions',
          content: value,
        }),
      });

      if (!templateResponse.ok) {
        throw new Error('Failed to save instructions to templates');
      }

      return templateResponse.json();
    },
    onSuccess: () => {
      toast({
        title: 'Success',
        description: 'Instructions saved and applied successfully',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  return (
    <Card className="h-full rounded-none">
      <CardHeader>
        <div className="flex justify-between items-center">
          <div>
            <CardTitle>Instructions</CardTitle>
            <CardDescription>
              Edit the instructions below to customize how the AI assistant behaves.
            </CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => saveTemplate.mutate()}
          >
            <Save className="h-4 w-4 mr-2" />
            Save Instructions
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <CodeMirror
          value={value}
          height="calc(100vh - 140px)"
          theme={vscodeDark}
          extensions={[markdown()]}
          onChange={handleChange}
          className="border rounded-md"
          placeholder="Enter your instructions here..."
        />
      </CardContent>
    </Card>
  );
}