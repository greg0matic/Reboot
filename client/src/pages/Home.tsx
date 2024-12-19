import { useState } from 'react';
import { SplitLayout } from '@/components/SplitLayout';
import { MobileFrame } from '@/components/MobileFrame';
import { PromptEditor } from '@/components/PromptEditor';
import { ChatInterface } from '@/components/ChatInterface';
import { ConversationFlowDesigner } from '@/components/ConversationFlowDesigner';

export default function Home() {
  const DEFAULT_PROMPT = `You are an AI assistant helping users with their mobile app.

Key Instructions:
- Be concise and clear in your responses
- Focus on providing actionable information
- Maintain a helpful and professional tone

Context:
The user is interacting with a mobile app simulation. Your responses should be formatted appropriately for the mobile interface.

Example interaction style:
User: How do I navigate the app?
Assistant: The main navigation is at the bottom of the screen. You can tap the icons to switch between different sections:
- Home 🏠
- Search 🔍
- Profile 👤`;

  const [prompt, setPrompt] = useState(DEFAULT_PROMPT);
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
    <div className="h-screen w-full bg-background">
      <div className="grid grid-cols-[1fr,400px] h-full">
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
            <ConversationFlowDesigner
              onSaveFlow={(nodes) => {
                console.log('Saving flow:', nodes);
                // TODO: Implement flow saving
              }}
              onTestFlow={(nodes) => {
                console.log('Testing flow:', nodes);
                // TODO: Implement flow testing
              }}
            />
          </div>
        </SplitLayout>
        <div className="h-full border-l">
          <PromptEditor
            value={prompt}
            onChange={handlePromptChange}
          />
        </div>
      </div>
    </div>
  );
}
