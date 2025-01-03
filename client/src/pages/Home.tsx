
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

export default function Home() {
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

  const handleSendMessage = async (message: string, showUserMessage: boolean = true) => {
    if (!message.trim()) return;

    if (showUserMessage) {
      setMessages((prev: Message[]) => {
        const newMessages = [...prev, { role: 'user', content: message }];
        if (newMessages.length === 2 && newMessages[1].role === 'user') {
          setMealName(newMessages[1].content.charAt(0).toUpperCase() + newMessages[1].content.slice(1));
        }
        localStorage.setItem('messages', JSON.stringify(newMessages));
        return newMessages;
      });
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
      setMessages((prev: Message[]) => {
        const newMessages = [...prev, { role: 'assistant', content: data.response }];
        localStorage.setItem('messages', JSON.stringify(newMessages));
        return newMessages;
      });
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
          onChange={() => {}}
        />
        <MobileFrame
          deviceType="iphone-14"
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
