import { useState } from 'react';
import { ChatInterface } from '@/components/ChatInterface';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { SplitLayout } from '@/components/SplitLayout';
import { InstructionCollaborator } from '@/components/InstructionCollaborator';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  options?: Array<{ label: string; value: string; style?: string; }>;
}

export function HomePage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [prompt, setPrompt] = useState('');

  const handleSendMessage = async (message: string) => {
    // Add user message
    setMessages(prev => [...prev, { role: 'user', content: message }]);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ message, prompt }),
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
        <SplitLayout>
          <div className="h-full overflow-hidden flex items-center justify-center bg-gray-100">
            <ChatInterface
              messages={messages}
              onSendMessage={handleSendMessage}
            />
          </div>
          <div className="h-full flex flex-col bg-[#202123] border-l border-[#2A2B32]">
            <div className="flex-1">
              <InstructionCollaborator
                currentInstructions={prompt}
                onSaveInstructions={setPrompt}
              />
            </div>
          </div>
        </SplitLayout>
      </div>
    </ErrorBoundary>
  );
}