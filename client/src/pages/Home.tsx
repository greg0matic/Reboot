import { useState } from 'react';
import { ChatInterface } from '@/components/ChatInterface';
import { Save } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useMutation } from '@tanstack/react-query';
import { SplitLayout } from '@/components/SplitLayout';

export default function Home() {
  const [prompt, setPrompt] = useState(`You are a helpful AI assistant.`);
  const [chatHistory, setChatHistory] = useState<Array<{role: string, content: string}>>([]);
  const { toast } = useToast();

  const saveTemplate = useMutation({
    mutationFn: async () => {
      const response = await fetch('/api/templates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Custom Instructions',
          description: 'Saved custom instructions',
          content: prompt,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to save instructions');
      }

      return response.json();
    },
    onSuccess: () => {
      toast({
        title: 'Success',
        description: 'Instructions saved successfully',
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

  const handleSendMessage = async (message: string) => {
    const newMessage = { role: 'user', content: message };
    setChatHistory(prev => [...prev, newMessage]);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, message })
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('API error:', response.status, errorText);
        setChatHistory(prev => [...prev, { 
          role: 'assistant', 
          content: `Error: Failed to get response from AI assistant. Status: ${response.status}` 
        }]);
        return;
      }

      const data = await response.json();
      setChatHistory(prev => [...prev, { role: 'assistant', content: data.response }]);
    } catch (error) {
      console.error('Failed to get response:', error);
      setChatHistory(prev => [...prev, { 
        role: 'assistant', 
        content: 'Error: Failed to connect to the AI assistant. Please try again.' 
      }]);
    }
  };

  return (
    <div className="h-screen w-full">
      <SplitLayout>
        <div className="h-full bg-[#343541] overflow-hidden">
          <ChatInterface
            messages={chatHistory}
            onSendMessage={handleSendMessage}
          />
        </div>
        <div className="h-full flex flex-col bg-[#202123] border-l border-[#2A2B32]">
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            className="flex-1 resize-none bg-transparent p-4 text-sm text-gray-300 border-0 focus:outline-none placeholder-gray-500"
            placeholder="Enter system instructions here..."
          />
          <button 
            onClick={() => saveTemplate.mutate()}
            className="h-[60px] flex items-center justify-center gap-2 border-t border-[#2A2B32] text-gray-300 hover:bg-[#2A2B32] transition-colors"
          >
            <Save className="h-4 w-4" />
            Save Instructions
          </button>
        </div>
      </SplitLayout>
    </div>
  );
}
