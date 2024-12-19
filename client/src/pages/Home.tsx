import { useState } from 'react';
import { ChatInterface } from '@/components/ChatInterface';
import { Save } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useMutation } from '@tanstack/react-query';

export default function Home() {
  const [prompt, setPrompt] = useState(`You are a helpful AI assistant.`);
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
  const [chatHistory, setChatHistory] = useState<Array<{role: string, content: string}>>([]);

  const handlePromptChange = (newPrompt: string) => {
    setPrompt(newPrompt);
  };

  const handleSendMessage = async (message: string) => {
    const newMessage = { role: 'user', content: message };
    setChatHistory(prev => [...prev, newMessage]);

    try {
      console.log('Sending message to API:', { prompt, message });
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
      console.log('Received response:', data);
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
    <div className="h-screen w-full flex">
      <div className="flex-1 bg-[#343541]">
        <ChatInterface
          messages={chatHistory}
          onSendMessage={handleSendMessage}
        />
      </div>
      <div className="w-[300px] border-l border-[#2A2B32] bg-[#202123]">
        <textarea
          value={prompt}
          onChange={(e) => handlePromptChange(e.target.value)}
          className="w-full h-[calc(100vh-60px)] resize-none bg-transparent p-4 text-sm text-gray-300 border-0 focus:outline-none placeholder-gray-500"
          placeholder="Enter system instructions here..."
        />
        <button 
          className="w-full h-[60px] flex items-center justify-center gap-2 border-t border-[#2A2B32] text-gray-300 hover:bg-[#2A2B32] transition-colors"
          onClick={() => saveTemplate.mutate()}
        >
          <Save className="h-4 w-4" />
          Save Instructions
        </button>
      </div>
    </div>
  );
}
