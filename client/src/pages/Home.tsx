import { useState, useRef } from 'react';
import { ChatInterface } from '@/components/ChatInterface';
import { MobileFrame } from '@/components/MobileFrame';
import { useToast } from '@/hooks/use-toast';
import NutritionPage from './NutritionPage';
import ExercisePage from './ExercisePage';
import GoalsPage from './GoalsPage';
import PlanPage from './PlanPage';
import MyMealsPage from './MyMealsPage';
import TrackingPage from './TrackingPage';
import StatusPage from './StatusPage';
import type { Message, OptionBubble, MealBubble, Bubble } from '@/components/ChatInterface';

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [currentPage, setCurrentPage] = useState<'plan' | 'goals' | 'meal' | 'my_meals' | 'tracking' | 'nutrition' | 'exercise' | 'status'>('status');
  const [mealName, setMealName] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const handlePageChange = (direction: 'prev' | 'next') => {
    const pages: ('plan' | 'goals' | 'meal' | 'my_meals' | 'tracking' | 'nutrition' | 'exercise' | 'status')[] = ['status', 'plan', 'goals', 'meal', 'my_meals', 'tracking', 'nutrition', 'exercise'];
    const currentIndex = pages.indexOf(currentPage);

    if (direction === 'prev' && currentIndex > 0) {
      setCurrentPage(pages[currentIndex - 1]);
    } else if (direction === 'next' && currentIndex < pages.length - 1) {
      setCurrentPage(pages[currentIndex + 1]);
    }
  };

  const handleSendMessage = async (message: string, showUserMessage: boolean = true) => {
    // Don't proceed with empty messages
    if (!message || typeof message !== 'string') return;

    try {
      if (showUserMessage) {
        setMessages(prev => {
          const newMessages = [...prev, { role: 'user', content: message }];
          // Set meal name from the second user message
          if (newMessages.length === 2 && newMessages[1].role === 'user') {
            console.log('Setting meal name:', newMessages[1].first_lines?.text);
            setMealName(newMessages[1].first_lines?.text.charAt(0).toUpperCase() + newMessages[1].first_lines?.text.slice(1) || '');
          }
          console.log('Current messages:', newMessages);
          localStorage.setItem('messages', JSON.stringify(newMessages));
          return newMessages;
        });
      }

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message }),
      });

      if (!response.ok) {
        throw new Error('Failed to get response from server');
      }

      const data = await response.json();
      console.log('Received response:', data);

      // Check if the meal metrics are valid (not empty or all zeros)
      const hasValidMetrics = data.meal_metrics?.data?.metrics && (
        data.meal_metrics.data.metrics.calories > 0 ||
        data.meal_metrics.data.metrics.fat_g > 0 ||
        data.meal_metrics.data.metrics.protein_g > 0 ||
        data.meal_metrics.data.metrics.carbs_g > 0
      );

      // Add the structured response to messages
      setMessages(prev => {
        const newMessages = [
          ...prev,
          {
            role: 'assistant',
            first_lines: {
              version: '1.0',
              text: data.text,
              tone: 'friendly'
            },
            next_question: data.next_question?.text,
            bubble_answers: hasValidMetrics ? [
              {
                type: 'meal_component',
                data: {
                  name: data.meal_metrics.data.name,
                  description: data.meal_metrics.data.description,
                  metrics: data.meal_metrics.data.metrics,
                  context: {
                    meal_type: data.meal_metrics.data.category
                  }
                }
              }
            ] : []
          }
        ];
        localStorage.setItem('messages', JSON.stringify(newMessages));
        return newMessages;
      });
    } catch (error: any) {
      console.error('Chat error:', error);
      const errorMessage = error.response?.data?.error || error.message || 'Failed to send message';
      toast({
        title: 'Error',
        description: errorMessage,
        variant: 'destructive',
      });

      if (error.response) {
        console.error('Response data:', error.response.data);
        console.error('Response status:', error.response.status);
      }
    }
  };

  const handleStart = async () => {
    try {
      // Make initial API call to trigger conversation
      await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'hi' })
      });
      setCurrentPage('meal');
    } catch (error) {
      console.error('Error starting conversation:', error);
      toast({
        title: 'Error',
        description: 'Failed to start conversation',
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
      await Promise.all([
        fetch('/api/chat/reset', { method: 'POST' }),
        fetch('/api/logs/clear', { method: 'POST' })
      ]);
      setMessages([]);
      toast({
        title: 'Success',
        description: 'Application and logs have been reset successfully.',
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
          accept="*"
          onChange={handleFileSelect}
        />
        <MobileFrame
          deviceType="iphone-14"
          onImportInstructions={handleImportInstructions}
          onResetApp={handleResetApp}
          onResetChat={handleResetChat}
          onStart={handleStart}
          onPageChange={handlePageChange}
        >
          {currentPage === 'plan' && <PlanPage />}
          {currentPage === 'goals' && <GoalsPage />}
          {currentPage === 'my_meals' && <MyMealsPage />}
          {currentPage === 'meal' && (
            <ChatInterface
              messages={messages}
              onSendMessage={handleSendMessage}
            />
          )}
          {currentPage === 'nutrition' && <NutritionPage mealName={mealName} />}
          {currentPage === 'exercise' && <ExercisePage />}
          {currentPage === 'tracking' && <TrackingPage />}
          {currentPage === 'status' && <StatusPage />}
        </MobileFrame>
      </div>
    </div>
  );
}