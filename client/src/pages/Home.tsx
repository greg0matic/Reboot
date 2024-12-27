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
      console.log('Sending message to chat API:', message); // Debug log

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message }),
      });

      if (!response.ok) {
        throw new Error('Failed to get response from server');
      }

      const data = await response.json();
      console.log('Received response from API:', data); // Debug log

      // Initialize bubbles array
      const bubbles: Bubble[] = [];
      let mainMessage = data.response;

      // Check for metrics JSON (delimited by \n\n`)
      const metricsMatch = data.response.match(/\n\n`([\s\S]*?)`([\s\S]*)?$/);
      if (metricsMatch) {
        try {
          const jsonStr = metricsMatch[1].trim();
          console.log('Raw JSON string to parse:', jsonStr); // Debug log

          const metricsData = JSON.parse(jsonStr);
          console.log('Successfully parsed metrics data:', metricsData); // Debug log

          // Add the metrics bubble regardless of type
          bubbles.push(metricsData as MealBubble);

          // Keep both parts of the text (before and after metrics)
          const beforeMetrics = data.response.slice(0, data.response.indexOf('\n\n`'));
          const afterMetrics = metricsMatch[2] ? metricsMatch[2].trim() : '';

          // Extract calories with fallback
          const calories = metricsData.data?.metrics?.calories 
            ? Math.round(metricsData.data.metrics.calories)
            : 'N/A';

          console.log('Extracted calorie value:', calories); // Debug log
          console.log('Message parts:', { 
            beforeMetrics, 
            calories, 
            afterMetrics 
          }); // Debug log

          // Format the message with the calorie value
          mainMessage = beforeMetrics;
          if (calories !== 'N/A') {
            mainMessage += '\n\nCalories: ' + calories;
          }
          if (afterMetrics) {
            mainMessage += '\n\n' + afterMetrics;
          }

          console.log('Final formatted message:', mainMessage); // Debug log
        } catch (error) {
          console.error('Failed to parse metrics JSON:', error);
          console.error('Raw JSON string that failed:', metricsMatch[1].trim());
        }
      }

      // Check for option bubbles (delimited by \n\n)
      const optionsMatch = mainMessage.match(/\n\n((?:[-•][\s\S]*)*)$/);
      if (optionsMatch) {
        const optionsText = optionsMatch[1];
        const optionLines = optionsText.split('\n');
        optionLines.forEach(line => {
          const match = line.match(/^[-•]\s*(.+)/);
          if (match) {
            bubbles.push({
              type: 'option',
              text: match[1].trim(),
              value: match[1].trim()
            });
          }
        });
        // Update mainMessage to exclude the options part
        mainMessage = mainMessage.slice(0, mainMessage.indexOf('\n\n' + optionsText));
      }

      console.log('Final message and bubbles:', { 
        mainMessage, 
        bubbles 
      }); // Debug log

      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: mainMessage.trim(),
          bubbles: bubbles.length > 0 ? bubbles : undefined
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