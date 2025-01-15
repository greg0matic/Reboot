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
import type { Message } from '@/components/ChatInterface';

interface HomeProps {
  handleSendMessage: (message: string, showUserMessage?: boolean) => Promise<void>;
}

export default function Home({ handleSendMessage }: HomeProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [currentPage, setCurrentPage] = useState<'plan' | 'goals' | 'meal' | 'my_meals' | 'tracking' | 'nutrition' | 'exercise' | 'status'>('meal');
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
      setMessages([]);
      localStorage.removeItem('messages');
      await fetch('/api/chat/reset', { method: 'POST' });
      await fetch('/api/logs/clear', { method: 'POST' });

      toast({
        title: 'Success',
        description: 'Application has been reset successfully.',
      });
    } catch (error: any) {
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
    <div className="min-h-screen bg-[#F5F5F5] p-4">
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
          onStart={() => {
            handleSendMessage('Please provide your response in JSON format', false);
          }}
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
          {currentPage === 'status' && (
            <StatusPage 
              handleSendMessage={handleSendMessage}
            />
          )}
        </MobileFrame>
      </div>
    </div>
  );
}