import { useState, useRef } from 'react';
import { ChatInterface } from '@/components/ChatInterface';
import { MobileFrame } from '@/components/MobileFrame';
import { useToast } from '@/hooks/use-toast';
import type { Message, OptionBubble, MealBubble, Bubble } from '@/components/ChatInterface';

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

      // Initialize bubbles array
      const bubbles: Bubble[] = [];
      let mainMessage = data.response;
      let metrics = undefined;

      // Check for metrics JSON (delimited by \n\n`)
      const metricsMatch = data.response.match(/\n\n`([\s\S]*?)`([\s\S]*)?$/);
      if (metricsMatch) {
        try {
          const jsonStr = metricsMatch[1].trim();
          const metricsData = JSON.parse(jsonStr);

          // Extract metrics if available
          if (metricsData.data?.metrics) {
            metrics = {
              calories: metricsData.data.metrics.calories,
              fat_g: metricsData.data.metrics.fat_g,
              protein_g: metricsData.data.metrics.protein_g,
              carbs_g: metricsData.data.metrics.carbs_g
            };
          }

          // Remove the metrics JSON from the main message
          mainMessage = data.response.slice(0, data.response.indexOf('\n\n`'));

          // Add any text that comes after the JSON block
          if (metricsMatch[2]) {
            mainMessage += '\n\n' + metricsMatch[2].trim();
          }
        } catch (error) {
          console.error('Failed to parse metrics JSON:', error);
        }
      }

      // Check for option bubbles (delimited by \n\n)
      const optionsMatch = mainMessage.match(/\n\n((?:[-•][\s\S]*)*)$/);
      if (optionsMatch) {
        const optionsText = optionsMatch[1];
        const optionLines = optionsText.split('\n');
        optionLines.forEach((line: string) => {
          const match = line.match(/^[-•]\s*(.+)/);
          if (match) {
            bubbles.push({
              type: 'option',
              text: match[1].trim(),
              value: match[1].trim()
            });
          }
        });
        // Remove the options part from the main message
        mainMessage = mainMessage.slice(0, mainMessage.indexOf('\n\n' + optionsText));
      }

      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: mainMessage.trim(),
          bubbles: bubbles.length > 0 ? bubbles : undefined,
          metrics: metrics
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