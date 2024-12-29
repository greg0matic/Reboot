
import { useState } from 'react';
import { ChatInterface } from '@/components/ChatInterface';
import type { Message } from '@/components/ChatInterface';

export default function MyMealsPage() {
  const [messages, setMessages] = useState<Message[]>([]);

  const handleSendMessage = async (message: string) => {
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message }),
      });

      if (!response.ok) {
        throw new Error('Failed to get response from server');
      }

      const data = await response.json();
      setMessages(prev => [...prev, { role: 'user', content: message }, { role: 'assistant', content: data.response }]);
    } catch (error) {
      console.error('Chat error:', error);
    }
  };

  return (
    <div className="flex flex-col min-h-[calc(100vh-env(safe-area-inset-top)-env(safe-area-inset-bottom))] bg-[#F2F6FC] [background-image:radial-gradient(#E2E7F3_1.5px,transparent_1.5px)] [background-size:16px_16px]">
      <div className="flex-1"></div>
      <ChatInterface messages={messages} onSendMessage={handleSendMessage} />
    </div>
  );
}
