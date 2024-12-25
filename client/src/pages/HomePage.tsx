import { useState } from 'react';
import { InstructionCollaborator } from '@/components/InstructionCollaborator';
import { ChatInterface } from '@/components/ChatInterface';
import { Button } from '@/components/ui/button';
import { SplitLayout } from '@/components/SplitLayout';
import { MobileFrame, type DeviceType } from '@/components/MobileFrame';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  options?: Array<{ label: string; value: string; style?: string }>;
}

export function HomePage() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [prompt, setPrompt] = useState('');
  const [currentDevice] = useState<DeviceType>('iphone-14');

  const handleSendMessage = async (message: string) => {
    if (!message.trim()) return;

    // Add user message
    setMessages(prev => [...prev, { role: 'user', content: message }]);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, prompt }),
      });

      if (!response.ok) {
        throw new Error('Failed to get response from server');
      }

      const data = await response.json();

      // Add assistant response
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
    <div className="h-screen w-full">
      <SplitLayout>
        <div className="h-full flex items-center justify-center bg-gray-100">
          <div className="relative">
            <MobileFrame deviceType={currentDevice}>
              <ChatInterface
                messages={messages}
                onSendMessage={handleSendMessage}
              />
            </MobileFrame>
          </div>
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
  );
}