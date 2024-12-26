import { useState, useRef } from 'react';
import { ChatInterface } from '@/components/ChatInterface';
import { MobileFrame } from '@/components/MobileFrame';
import { useToast } from '@/hooks/use-toast';
import type { Message, OptionBubble } from '@/components/ChatInterface';

function extractBubbleOptions(content: string): {
  bubbles: OptionBubble[];
  cleanContent: string;
} {
  try {
    // Initialize return values
    const bubbles: OptionBubble[] = [];
    let cleanContent = content;

    // Try to parse any JSON objects in the content
    const jsonMatches = content.match(/\{[^{}]*\}/g) || [];
    for (const jsonStr of jsonMatches) {
      try {
        const parsed = JSON.parse(jsonStr);
        // Check if this is a valid bubble option
        if (
          parsed.type === 'option' &&
          typeof parsed.text === 'string' &&
          typeof parsed.value === 'string'
        ) {
          bubbles.push({
            type: 'option',
            text: parsed.text,
            value: parsed.value,
            style: parsed.style || 'default',
          });
          // Remove the JSON string from clean content
          cleanContent = cleanContent.replace(jsonStr, '');
        }
      } catch (err) {
        console.error('Failed to parse individual bubble:', err);
      }
    }

    return {
      bubbles,
      cleanContent: cleanContent.trim(),
    };
  } catch (error) {
    console.error('Failed to parse bubble options:', error);
    return {
      bubbles: [],
      cleanContent: content,
    };
  }
}

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const handleSendMessage = async (message: string) => {
    if (!message.trim()) return;

    setMessages((prev) => [...prev, { role: 'user', content: message }]);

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

      // If the response already includes parsed bubbles, use them directly
      if (data.bubbles && Array.isArray(data.bubbles)) {
        setMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            content: data.response || '',
            bubbles: data.bubbles,
          },
        ]);
      } else {
        // Otherwise try to extract bubbles from the response text
        const { bubbles, cleanContent } = extractBubbleOptions(data.response);
        setMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            content: cleanContent,
            bubbles,
          },
        ]);
      }
    } catch (error) {
      console.error('Chat error:', error);
      toast({
        title: 'Error',
        description: 'Failed to send message. Please try again.',
        variant: 'destructive',
      });
    }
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