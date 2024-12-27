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

      console.log('Full API Response:', data.response);

      // Check for metrics JSON (delimited by \n\n`)
      const metricsMatch = data.response.match(/\n\n`([\s\S]*?)`([\s\S]*)?$/);
      if (metricsMatch) {
        console.log('Full metrics match:', metricsMatch);
        console.log('Metrics match groups:', {
          fullMatch: metricsMatch[0],
          jsonContent: metricsMatch[1],
          remainingText: metricsMatch[2]
        });

        try {
          const jsonStr = metricsMatch[1].trim();
          console.log('Raw metrics JSON string:', jsonStr);

          // Attempt to clean the JSON string
          const cleanJsonStr = jsonStr.replace(/[\u200B-\u200D\uFEFF]/g, '')
                                    .replace(/\n/g, ' ')
                                    .trim();
          console.log('Cleaned metrics JSON string:', cleanJsonStr);

          let metricsData;
          try {
            metricsData = JSON.parse(cleanJsonStr);
            console.log('Successfully parsed metrics data:', metricsData);
          } catch (parseError) {
            console.error('JSON.parse error:', parseError);
            console.error('Failed JSON string:', cleanJsonStr);
            throw parseError;
          }

          if (metricsData && typeof metricsData === 'object') {
            if (metricsData.type === 'meal_component' && metricsData.data?.metrics) {
              bubbles.push(metricsData as MealBubble);

              // Keep both parts of the text (before and after metrics)
              const beforeMetrics = data.response.slice(0, data.response.indexOf('\n\n`'));
              const afterMetrics = metricsMatch[2] ? metricsMatch[2].trim() : '';

              // Extract calories with validation
              const calories = metricsData.data.metrics?.calories 
                ? Math.round(Number(metricsData.data.metrics.calories))
                : 'N/A';

              // Validate calories is a number
              if (calories !== 'N/A' && !isNaN(calories)) {
                mainMessage = beforeMetrics;
                mainMessage += '\n\nCalories: ' + calories;
                if (afterMetrics) {
                  mainMessage += '\n\n' + afterMetrics;
                }
              } else {
                console.warn('Invalid calories value:', metricsData.data.metrics?.calories);
                mainMessage = beforeMetrics;
                if (afterMetrics) {
                  mainMessage += '\n\n' + afterMetrics;
                }
              }
            } else {
              console.warn('Invalid metrics format - missing required fields:', metricsData);
            }
          } else {
            console.warn('Parsed data is not an object:', metricsData);
          }
        } catch (error) {
          console.error('Metrics processing error:', error);
          console.error('Raw metrics match:', metricsMatch[1]);
          // Continue with the original message if metrics parsing fails
          mainMessage = data.response;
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
        description: error instanceof Error ? error.message : 'Failed to send message. Please try again.',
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