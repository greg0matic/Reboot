import mammoth from 'mammoth';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Send, Save } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { queryClient } from '@/lib/queryClient';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

interface InstructionCollaboratorProps {
  onSaveInstructions: (instructions: string) => void;
  currentInstructions: string;
}

export function InstructionCollaborator({
  onSaveInstructions,
  currentInstructions,
}: InstructionCollaboratorProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: "Hi! I'm here to help you develop the perfect instructions for your AI assistant. What kind of behavior would you like to define?",
    },
  ]);
  const [input, setInput] = useState('');
  const [draftInstructions, setDraftInstructions] = useState(currentInstructions);
  const [isViewingDraft, setIsViewingDraft] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    const newMessage: Message = { role: 'user', content: input };
    setMessages(prev => [...prev, newMessage]);
    setInput('');

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 60000);

      // First reset the chat context
      await fetch('/api/chat/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        signal: controller.signal,
        body: JSON.stringify({
          message: input,
          timestamp: new Date().getTime(), // Add timestamp to prevent caching
        }),
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(
          `Failed to get AI response: ${
            errorText ? JSON.parse(errorText).error || errorText : 'Unknown error'
          }`
        );
      }

      const data = await response.json();
      setMessages(prev => [...prev, { role: 'assistant', content: data.response }]);

      // Invalidate any cached queries
      queryClient.invalidateQueries({ queryKey: ['/api/chat'] });
    } catch (error: any) {
      console.error('AI Response Error:', error);
      toast({
        title: 'Error',
        description: error.name === 'AbortError'
          ? 'Request took too long. Please try again with a shorter message.'
          : (error.message || 'Failed to get AI response. Please try again.'),
        variant: 'destructive',
      });
    }
  };

  const handleImportInstructions = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      console.log('No file selected');
      toast({
        title: 'Error',
        description: 'No file selected',
        variant: 'destructive',
      });
      return;
    }

    try {
      console.log('Processing file:', file.name, 'type:', file.type);
      let content = '';

      if (file.name.endsWith('.doc') || file.name.endsWith('.docx')) {
        console.log('Processing Word document');
        const buffer = await file.arrayBuffer();
        const uint8Array = new Uint8Array(buffer);
        const result = await mammoth.extractRawText({
          arrayBuffer: uint8Array.buffer,
        });
        content = result.value;
      } else {
        console.log('Processing text file');
        content = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = (e) => resolve(e.target?.result as string);
          reader.onerror = () => reject(new Error('Failed to read file'));
          reader.readAsText(file);
        });
      }

      console.log('File content length:', content.length);
      let instructions = content;

      // Try parsing as JSON
      try {
        const jsonContent = JSON.parse(content);
        if (jsonContent.instructions) {
          instructions = typeof jsonContent.instructions === 'string' 
            ? jsonContent.instructions 
            : JSON.stringify(jsonContent.instructions, null, 2);
        }
      } catch (error) {
        console.log('Not valid JSON, using as plain text');
      }

      if (!instructions.trim()) {
        throw new Error('Could not extract valid instructions from file');
      }

      console.log('Resetting chat context before applying new instructions');
      // Reset the chat context first
      await fetch('/api/chat/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });

      console.log('Applying new instructions');
      const chatResponse = await fetch('/api/chat/instructions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          instructions,
          timestamp: new Date().getTime(), // Add timestamp to prevent caching
        }),
      });

      if (!chatResponse.ok) {
        const errorText = await chatResponse.text();
        throw new Error(
          `Failed to apply instructions: ${
            errorText ? JSON.parse(errorText).error || errorText : 'Server error'
          }`
        );
      }

      // Verify the instructions were applied
      console.log('Verifying instructions application');
      const verificationResponse = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          message: 'test',
          timestamp: new Date().getTime(),
        }),
      });

      if (!verificationResponse.ok) {
        throw new Error('Failed to verify instructions application');
      }

      // Save the instructions
      console.log('Saving instructions');
      await onSaveInstructions(instructions);

      // Invalidate cached queries
      queryClient.invalidateQueries({ queryKey: ['/api/chat'] });
      queryClient.invalidateQueries({ queryKey: ['/api/chat/instructions'] });

      setDraftInstructions(instructions);
      setIsViewingDraft(true);

      toast({
        title: 'Success',
        description: 'Instructions imported and applied successfully',
      });

    } catch (error: any) {
      console.error('Import error:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to import instructions',
        variant: 'destructive',
      });

      const fileInput = document.getElementById('instruction-file-input') as HTMLInputElement;
      if (fileInput) {
        fileInput.value = '';
      }
    }
  };

  const handleSaveInstructions = () => {
    if (draftInstructions.trim()) {
      onSaveInstructions(draftInstructions);
      toast({
        title: 'Success',
        description: 'Instructions saved successfully',
      });
      setIsViewingDraft(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#202123]">
      <div className="flex-1 overflow-hidden">
        <ScrollArea className="h-[calc(100vh-250px)]">
          {messages.map((message, i) => (
            <div
              key={i}
              className={`p-4 ${
                message.role === 'assistant' ? 'bg-[#2A2B32]' : ''
              }`}
            >
              <div className={`flex gap-4 text-gray-300`}>
                <div className={`w-8 h-8 rounded-sm flex items-center justify-center flex-shrink-0 ${
                  message.role === 'assistant' ? 'bg-teal-500' : 'bg-[#8C77EC]'
                }`}>
                  {message.role === 'assistant' ? 'AI' : 'You'}
                </div>
                <div className="flex-1 whitespace-pre-wrap">
                  {message.content}
                </div>
              </div>
            </div>
          ))}
        </ScrollArea>
      </div>

      <div className="p-4 border-t border-[#2A2B32]">
        <form onSubmit={handleSubmit}>
          <div className="relative">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Discuss instructions here..."
              className="w-full resize-none bg-[#40414F] rounded-lg pl-4 pr-12 py-3 focus:outline-none border-0 text-gray-100 placeholder-gray-500"
              rows={1}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmit(e);
                }
              }}
            />
            <button
              type="submit"
              className="absolute right-2 bottom-2.5 p-1.5 rounded-lg hover:bg-[#2A2B32] transition-colors text-gray-400 hover:text-gray-300"
            >
              <Send className="h-5 w-5" />
            </button>
          </div>
        </form>

        <div className="flex gap-2 mt-4">
          <input
            type="file"
            accept=".txt,.json,.doc,.docx"
            onChange={handleImportInstructions}
            className="hidden"
            id="instruction-file-input"
          />
          <Button
            variant="outline"
            className="flex-1"
            onClick={() => document.getElementById('instruction-file-input')?.click()}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-4 w-4 mr-2"
            >
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
            Import
          </Button>
          <Button
            variant="outline"
            className="flex-1"
            onClick={() => setIsViewingDraft(!isViewingDraft)}
          >
            {isViewingDraft ? 'Back to Chat' : 'View Draft'}
          </Button>
          <Button
            variant="default"
            className="flex-1"
            onClick={handleSaveInstructions}
          >
            <Save className="h-4 w-4 mr-2" />
            Save
          </Button>
        </div>

        {isViewingDraft && (
          <div className="mt-4">
            <textarea
              value={draftInstructions}
              onChange={(e) => setDraftInstructions(e.target.value)}
              className="w-full h-[200px] resize-none bg-[#2A2B32] rounded-lg p-4 text-sm text-gray-300 border border-[#4A4B52] focus:outline-none focus:border-[#6A6B72] focus:ring-1 focus:ring-[#6A6B72]"
              placeholder="Current draft of instructions..."
            />
          </div>
        )}
      </div>
    </div>
  );
}