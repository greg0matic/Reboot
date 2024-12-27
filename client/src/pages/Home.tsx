import { useState } from 'react';
import { ChatInterface, type Message } from '@/components/ChatInterface';
import { useToast } from '@/hooks/use-toast';

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const { toast } = useToast();

  const handleSendMessage = async (message: string) => {
    try {
      // Add user message
      const userMessage: Message = {
        role: 'user',
        content: message
      };

      setMessages(prev => [...prev, userMessage]);

      // Make API call to get response
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ message })
      });

      if (!response.ok) {
        throw new Error('Failed to get response');
      }

      const data = await response.json();

      // Add assistant message
      const assistantMessage: Message = {
        role: 'assistant',
        content: data.message,
        bubbles: data.bubbles || []
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      console.error('Error sending message:', error);
      toast({
        title: 'Error',
        description: 'Failed to send message. Please try again.',
        variant: 'destructive',
      });
    }
  };

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      <ChatInterface 
        messages={messages}
        onSendMessage={handleSendMessage}
      />
    </div>
  );
}