import { useState } from 'react';
import { ChatInterface } from '@/components/ChatInterface';
import { ErrorBoundary } from '@/components/ErrorBoundary';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  options?: Array<{ label: string; value: string; style?: string; }>;
}

export function HomePage() {
  const [messages, setMessages] = useState<Message[]>([]);

  const handleSendMessage = async (message: string) => {
    // Add user message
    setMessages(prev => [...prev, { role: 'user', content: message }]);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ message }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      setMessages(prev => [...prev, { 
        role: 'assistant', 
        content: data.response,
        options: data.options 
      }]);
    } catch (error) {
      console.error('Failed to send message:', error);
      setMessages(prev => [...prev, { 
        role: 'assistant', 
        content: 'Sorry, I encountered an error processing your message.'
      }]);
    }
  };

  return (
    <ErrorBoundary>
      <div className="h-screen">
        <ChatInterface
          messages={messages}
          onSendMessage={handleSendMessage}
        />
      </div>
    </ErrorBoundary>
  );
}
