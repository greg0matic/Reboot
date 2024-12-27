import { useState, useRef } from 'react';
import { ChatInterface } from '@/components/ChatInterface';
import { MobileFrame } from '@/components/MobileFrame';
import { useToast } from '@/hooks/use-toast';
import type { Message, OptionBubble } from '@/components/ChatInterface';

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const handleSendMessage = async (message: string, showUserMessage: boolean = true) => {
    if (!message.trim()) return;

    if (showUserMessage) {
      setMessages((prev) => [...prev, { role: 'user', content: message }]);
    }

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

      // Split the response into message and options
      const parts = data.response.split('\n\n');
      const mainMessage = parts[0];

      // Extract option bubbles if present
      const optionBubbles: OptionBubble[] = [];
      if (parts.length > 1) {
        const optionsText = parts[1];
        const optionLines = optionsText.split('\n');
        optionLines.forEach(line => {
          const match = line.match(/^[-•]\s*(.+)/);
          if (match) {
            optionBubbles.push({
              type: 'option',
              text: match[1].trim(),
              value: match[1].trim()
            });
          }
        });
      }

      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: mainMessage,
          bubbles: optionBubbles.length > 0 ? optionBubbles : undefined
        },
      ]);
    } catch (error) {
      console.error('Chat error:', error);
      toast({
        title: 'Error',
        description: 'Failed to send message. Please try again.',
        variant: 'destructive',
      });
    }
  };

  const handleStart = async () => {
    // Pass false as the second argument to not show the initial "hi" message
    await handleSendMessage('hi', false);
  };

  const handleImportInstructions = () => {
    fileInputRef.current?.click();
  };

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const instructions = text.trim();

      const response = await fetch('/api/chat/instructions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ instructions }),
      });

      if (!response.ok) {
        throw new Error('Failed to import instructions');
      }

      toast({
        title: 'Success',
        description: 'Instructions imported successfully.',
      });

      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (error) {
      console.error('Failed to import instructions:', error);
      toast({
        title: 'Error',
        description: 'Failed to import instructions. Please try again.',
        variant: 'destructive',
      });
    }
  };

  const handleResetApp = async () => {
    try {
      await fetch('/api/chat/reset', { method: 'POST' });
      setMessages([]);
      toast({
        title: 'Success',
        description: 'Application has been reset successfully.',
      });
    } catch (error) {
      console.error('Failed to reset app:', error);
      toast({
        title: 'Error',
        description: 'Failed to reset the application.',
        variant: 'destructive',
      });
    }
  };

  const handleResetChat = () => {
    setMessages([]);
    toast({
      title: 'Success',
      description: 'Chat history has been cleared.',
    });
  };

  return (
    <div className="min-h-screen bg-gray-100 p-4">
      <div className="container mx-auto max-w-6xl">
        <input
          type="file"
          ref={fileInputRef}
          className="hidden"
          accept=".txt,.md"
          onChange={handleFileSelect}
        />
        <MobileFrame
          deviceType="iphone-14"
          onImportInstructions={handleImportInstructions}
          onResetApp={handleResetApp}
          onResetChat={handleResetChat}
          onStart={handleStart}
        >
          <ChatInterface
            messages={messages}
            onSendMessage={handleSendMessage}
          />
        </MobileFrame>
      </div>
    </div>
  );
}