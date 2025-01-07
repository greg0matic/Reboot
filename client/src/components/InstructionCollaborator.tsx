
import mammoth from 'mammoth';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Send, Save } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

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

    // Add user message
    const newMessage: Message = { role: 'user', content: input };
    setMessages(prev => [...prev, newMessage]);
    setInput('');

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 60000); // 60 second timeout

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        signal: controller.signal,
        body: JSON.stringify({
          message: input,
          prompt: `You are an AI assistant specifically focused on helping users refine and improve their AI chat instructions. When users provide instructions about using chat bubbles or interactive elements, analyze their instructions and provide specific, actionable feedback. Respond with clear suggestions for improvement, examples, and ask clarifying questions when needed.

Current instructions being refined:
${currentInstructions}`,
        }),
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorText = await response.text();
        const errorData = errorText ? JSON.parse(errorText) : {};
        throw new Error(errorData.error || errorText || 'Failed to get AI response');
      }

      const data = await response.json();
      setMessages(prev => [...prev, { role: 'assistant', content: data.response }]);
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
      toast({
        title: 'Error',
        description: 'No file selected',
        variant: 'destructive',
      });
      return;
    }

    // Validate file size (max 1MB)
    if (file.size > 1024 * 1024) {
      toast({
        title: 'Error',
        description: 'File too large. Maximum size is 1MB',
        variant: 'destructive',
      });
      return;
    }

    try {
      let content = '';
      if (file.name.endsWith('.doc') || file.name.endsWith('.docx')) {
        try {
          const buffer = await file.arrayBuffer();
          const uint8Array = new Uint8Array(buffer);
          const result = await mammoth.extractRawText({
            arrayBuffer: uint8Array.buffer,
          });
          content = result.value;
          
          if (!content.trim()) {
            throw new Error('No text content found in Word document');
          }
        } catch (error) {
          console.error('Word document processing error:', error);
          throw new Error('Failed to read Word document. Please ensure it contains text content.');
        }
      } else {
        content = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = (e) => resolve(e.target?.result as string);
          reader.onerror = (e) => reject(e);
          reader.readAsText(file);
        });
      }

      let instructions = '';

      // Try parsing as JSON first
      try {
        console.log("[Instructions] Attempting to parse JSON content");
        const jsonContent = JSON.parse(content);
        
        if (typeof jsonContent === 'object' && jsonContent.instructions) {
          console.log("[Instructions] Found instructions object:", {
            format: typeof jsonContent.instructions === 'object' ? 'unified' : 'simple',
            hasDescription: !!jsonContent.instructions.description,
            hasSteps: !!jsonContent.instructions.steps,
            hasMealMetrics: !!jsonContent.instructions.meal_metrics,
            hasConversationFlow: !!jsonContent.instructions.conversation_flow
          });

          if (typeof jsonContent.instructions === 'object') {
            const { description, steps, meal_metrics, conversation_flow } = jsonContent.instructions;
            if (!description || !steps || !meal_metrics || !conversation_flow) {
              console.warn("[Instructions] Missing required fields in unified format:", {
                description: !!description,
                steps: !!steps,
                meal_metrics: !!meal_metrics,
                conversation_flow: !!conversation_flow
              });
            }
            instructions = JSON.stringify({
              description,
              steps,
              meal_metrics,
              conversation_flow
            }, null, 2);
          } else {
            instructions = jsonContent.instructions;
          }
        } else {
          console.warn("[Instructions] JSON parsed but no instructions field found");
          instructions = content;
        }
      } catch (error) {
        console.error("[Instructions] JSON parsing failed:", error);
        // If not JSON, use as plain text if it's not empty
        if (content.trim()) {
          instructions = content.trim();
        } else {
          throw new Error('File content is empty');
        }
      }

      if (!instructions) {
        throw new Error('Could not extract valid instructions from file');
      }

      setDraftInstructions(instructions);

      // First apply instructions to chat context
      const chatResponse = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: "Apply these instructions",
          prompt: instructions,
        }),
      });

      if (!chatResponse.ok) {
        throw new Error('Failed to apply imported instructions');
      }

      // Verify instructions were applied by making a test request
      const verificationResponse = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: "hi",
        }),
      });

      if (!verificationResponse.ok) {
        throw new Error('Failed to verify instructions were applied');
      }

      // Then try to save the instructions
      try {
        await onSaveInstructions(instructions);
        toast({
          title: 'Success',
          description: 'Instructions imported and applied successfully',
        });
        setIsViewingDraft(true);
      } catch (saveError: any) {
        throw new Error(`Failed to save imported instructions: ${saveError.message}`);
      }

    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to import instructions',
        variant: 'destructive',
      });
      // Reset the file input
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