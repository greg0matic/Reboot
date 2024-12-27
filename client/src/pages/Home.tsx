import { useState } from 'react';
import { ChatInterface, type Message } from '@/components/ChatInterface';
import { useMutation } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const { toast } = useToast();

  const chatMutation = useMutation({
    mutationFn: async (message: string) => {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ message }),
      });

      if (!response.ok) {
        throw new Error('Failed to send message');
      }

      return response.json();
    },
    onSuccess: (data) => {
      // Add user message
      setMessages((prev) => [
        ...prev,
        { role: 'user', content: data.userMessage },
      ]);

      // Add assistant response with any bubbles
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: data.response,
          bubbles: data.bubbles,
        },
      ]);
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to send message',
        variant: 'destructive',
      });
    },
  });

  const handleSendMessage = async (message: string) => {
    await chatMutation.mutateAsync(message);
  };

  return (
    <div className="h-screen flex flex-col">
      <ChatInterface 
        messages={messages}
        onSendMessage={handleSendMessage}
      />
    </div>
  );
}