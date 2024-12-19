import { useState } from 'react';
import { SplitLayout } from '@/components/SplitLayout';
import { MobileFrame } from '@/components/MobileFrame';
import { PromptEditor } from '@/components/PromptEditor';
import { ChatInterface } from '@/components/ChatInterface';

export default function Home() {
  const [prompt, setPrompt] = useState('');
  const [chatHistory, setChatHistory] = useState<Array<{role: string, content: string}>>([]);

  const handlePromptChange = (newPrompt: string) => {
    setPrompt(newPrompt);
  };

  const handleSendMessage = async (message: string) => {
    const newMessage = { role: 'user', content: message };
    setChatHistory(prev => [...prev, newMessage]);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, message })
      });
      
      const data = await response.json();
      setChatHistory(prev => [...prev, { role: 'assistant', content: data.response }]);
    } catch (error) {
      console.error('Failed to get response:', error);
    }
  };

  return (
    <div className="h-screen w-full bg-background">
      <SplitLayout>
        <div className="h-full flex items-center justify-center p-4">
          <MobileFrame>
            <ChatInterface
              messages={chatHistory}
              onSendMessage={handleSendMessage}
            />
          </MobileFrame>
        </div>
        <div className="h-full">
          <PromptEditor
            value={prompt}
            onChange={handlePromptChange}
          />
        </div>
      </SplitLayout>
    </div>
  );
}
