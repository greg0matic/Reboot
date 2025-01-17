import { useState, useEffect } from 'react';
import { Toaster } from './components/ui/toaster';
import TrackingPage from "@/pages/TrackingPage";
import GoalsPage from "@/pages/GoalsPage";
import MyMealsPage from "@/pages/MyMealsPage";
import NutritionPage from "@/pages/NutritionPage";
import ExercisePage from "@/pages/ExercisePage";
import StatusPage from "@/pages/StatusPage";
import DevelopersPage from "@/pages/DevelopersPage";
import Home from "@/pages/Home";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ErrorBoundary } from '@/components/ErrorBoundary';


const queryClient = new QueryClient();


function App() {
  const [currentScreen, setCurrentScreen] = useState<'plan' | 'goals' | 'meal' | 'my_meals' | 'tracking' | 'nutrition' | 'exercise' | 'status' | 'developers'>('status');
  const [messages, setMessages] = useState<any[]>([]);

  useEffect(() => {
    if (currentScreen === 'status') {
      setMessages([]);
      localStorage.removeItem('messages');
    }
  }, [currentScreen]);

  const handleSendMessage = async (message: string) => {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message }),
    });
    const data = await response.json();
    setMessages(prev => [...prev, { role: 'user', content: message }, data]);
  };

  const renderScreen = () => {
    switch (currentScreen) {
      case 'tracking':
        return <TrackingPage />;
      case 'goals':
        return <GoalsPage />;
      case 'my_meals':
        return <MyMealsPage />;
      case 'nutrition':
        return <NutritionPage mealName="" setCurrentScreen={setCurrentScreen} />;
      case 'exercise':
        return <ExercisePage />;
      case 'status':
        return <StatusPage handleSendMessage={async () => {}} setCurrentScreen={setCurrentScreen} />;
      case 'developers':
        return <DevelopersPage setCurrentScreen={setCurrentScreen} />;
      case 'meal':
        return <Home messages={messages} onSendMessage={handleSendMessage} setCurrentScreen={setCurrentScreen} />;
      case 'plan':
        return <Home messages={messages} onSendMessage={handleSendMessage} setCurrentScreen={setCurrentScreen} />;
      default:
        return <StatusPage handleSendMessage={async () => {}} setCurrentScreen={setCurrentScreen} />;
    }
  };

  return (
    <div className="app min-h-screen bg-background">
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          {renderScreen()}
        </QueryClientProvider>
      </ErrorBoundary>
      <Toaster />
    </div>
  );
}

export default App;