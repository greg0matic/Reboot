import { useState, useRef, useEffect } from 'react';
import { ChatInterface } from '@/components/ChatInterface';
import { useToast } from '@/hooks/use-toast';
import { useHashLocation } from '@/hooks/use-hash-location';
import NutritionPage from './NutritionPage';
import ExercisePage from './ExercisePage';
import GoalsPage from './GoalsPage';
import PlanPage from './PlanPage';
import MyMealsPage from './MyMealsPage';
import TrackingPage from './TrackingPage';
import StatusPage from './StatusPage';
import type { Message } from '@/components/ChatInterface';

interface HomeProps {
  setCurrentScreen: (screen: 'plan' | 'goals' | 'meal' | 'my_meals' | 'tracking' | 'nutrition' | 'exercise' | 'status' | 'developers') => void;
}

export default function Home({ setCurrentScreen }: HomeProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [mealName, setMealName] = useState<string>('');
  const [currentScreen, setLocalScreen] = useState<'plan' | 'goals' | 'meal' | 'my_meals' | 'tracking' | 'nutrition' | 'exercise' | 'status' | 'developers'>('meal');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  // Remove URL-based navigation

  const handleSendMessage = async (message: string, showUserMessage: boolean = true) => {
    if (!message || typeof message !== 'string') return;

    try {
      if (showUserMessage) {
        setMessages(prev => {
          const newMessages = [...prev, { role: 'user', content: message }];
          if (newMessages.length === 2 && newMessages[1].role === 'user') {
            setMealName(newMessages[1].conversation_response?.text.charAt(0).toUpperCase() + newMessages[1].conversation_response?.text.slice(1) || '');
          }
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
      setMessages(prev => {
        const newMessages = [...prev, { role: 'assistant', ...data }];
        localStorage.setItem('messages', JSON.stringify(newMessages));
        return newMessages;
      });
    } catch (error: any) {
      console.error('Chat error:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to send message',
        variant: 'destructive',
      });
    }
  };

  const renderCurrentScreen = () => {
    switch (currentScreen) {
      case 'plan':
        return <PlanPage />;
      case 'goals':
        return <GoalsPage />;
      case 'meal':
        return <ChatInterface messages={messages} onSendMessage={handleSendMessage} setCurrentScreen={setCurrentScreen} />;
      case 'my_meals':
        return <MyMealsPage />;
      case 'tracking':
        return <TrackingPage />;
      case 'nutrition':
        return <NutritionPage mealName={mealName} />;
      case 'exercise':
        return <ExercisePage />;
      case 'status':
        return (
          <StatusPage
            handleSendMessage={handleSendMessage}
            setCurrentScreen={(screen) => setCurrentScreen(screen)}
          />
        );
      default:
        return <StatusPage handleSendMessage={handleSendMessage} setCurrentScreen={setCurrentScreen} />;
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <input
        type="file"
        ref={fileInputRef}
        className="hidden"
        accept="*"
        onChange={async (event: React.ChangeEvent<HTMLInputElement>) => {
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
        }}
      />
      {renderCurrentScreen()}
    </div>
  );
}