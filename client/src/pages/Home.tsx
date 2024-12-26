import { useState } from 'react';
import { ChatInterface } from '@/components/ChatInterface';
import { MobileFrame } from '@/components/MobileFrame';
import { useToast } from '@/hooks/use-toast';
import type { Message, OptionBubble } from '@/components/ChatInterface';
import { InstructionCollaborator } from '@/components/InstructionCollaborator';

function extractBubbleOptions(content: string): {
  bubbles: OptionBubble[];
  cleanContent: string;
} {
  try {
    const bubbles: OptionBubble[] = [];
    const lines = content.split('\n');
    let cleanedContent = '';

    for (const line of lines) {
      const trimmedLine = line.trim();
      if (trimmedLine.startsWith('{') && trimmedLine.endsWith('}')) {
        try {
          const parsed = JSON.parse(trimmedLine);
          if (
            parsed.text && 
            typeof parsed.text === 'string' &&
            parsed.value && 
            typeof parsed.value === 'string'
          ) {
            bubbles.push({
              type: 'option',
              text: parsed.text,
              value: parsed.value,
              style: parsed.style || 'default'
            });
            continue;
          }
        } catch (err) {
          cleanedContent += line + '\n';
        }
      } else {
        cleanedContent += line + '\n';
      }
    }

    return {
      bubbles,
      cleanContent: cleanedContent.trim()
    };
  } catch (error) {
    console.error('Failed to parse bubble options:', error);
    return {
      bubbles: [],
      cleanContent: content
    };
  }
}

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [currentInstructions, setCurrentInstructions] = useState<string>('');
  const { toast } = useToast();

  const handleSendMessage = async (message: string) => {
    if (!message.trim()) return;

    setMessages(prev => [...prev, { role: 'user', content: message }]);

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
      const { bubbles, cleanContent } = extractBubbleOptions(data.response);

      setMessages(prev => [...prev, {
        role: 'assistant',
        content: cleanContent,
        bubbles
      }]);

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
    document.getElementById('instruction-file-input')?.click();
  };

  const handleSaveInstructions = async (instructions: string) => {
    try {
      await fetch('/api/chat/instructions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ instructions }),
      });
      setCurrentInstructions(instructions);
      toast({
        title: 'Success',
        description: 'Instructions updated successfully.',
      });
    } catch (error) {
      console.error('Failed to save instructions:', error);
      toast({
        title: 'Error',
        description: 'Failed to update instructions.',
        variant: 'destructive',
      });
    }
  };

  const handleResetApp = async () => {
    try {
      await fetch('/api/chat/reset', { method: 'POST' });
      setMessages([]);
      setCurrentInstructions('');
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
        {!currentInstructions ? (
          <InstructionCollaborator
            onSaveInstructions={handleSaveInstructions}
            currentInstructions={currentInstructions}
          />
        ) : (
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
        )}
      </div>
    </div>
  );
}