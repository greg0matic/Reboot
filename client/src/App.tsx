import { Switch, Route } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { AlertCircle } from "lucide-react";
import { useState } from "react";
import Home from "@/pages/Home";
import TrackingPage from "@/pages/TrackingPage";
import GoalsPage from "@/pages/GoalsPage";
import MyMealsPage from "@/pages/MyMealsPage";
import NutritionPage from "@/pages/NutritionPage";
import ExercisePage from "@/pages/ExercisePage";
import StatusPage from "@/pages/StatusPage";
import DevelopersPage from "@/pages/DevelopersPage";
import { Toaster } from './components/ui/toaster';
import { useToast } from "@/hooks/use-toast";

function App() {
  const [messages, setMessages] = useState<any[]>([]);
  const { toast } = useToast();

  const handleSendMessage = async (message: string, showUserMessage: boolean = true) => {
    if (!message || typeof message !== 'string') return;

    try {
      if (showUserMessage) {
        setMessages(prev => {
          const newMessages = [...prev, { role: 'user', content: message }];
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

      setMessages(prev => {
        const newMessages = [
          ...prev,
          {
            role: 'assistant',
            ...data
          }
        ];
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

  return (
    <div className="app">
      <Switch>
        <Route path="/" component={() => (
          <StatusPage
            handleSendMessage={handleSendMessage}
          />
        )} />
        <Route path="/index.html" component={() => (
          <StatusPage
            handleSendMessage={handleSendMessage}
          />
        )} />
        <Route path="/meal" component={() => (
          <Home handleSendMessage={handleSendMessage} />
        )} />
        <Route path="/tracking" component={TrackingPage} />
        <Route path="/goals" component={GoalsPage} />
        <Route path="/my-meals" component={MyMealsPage} />
        <Route path="/nutrition" component={() => <NutritionPage mealName="" />} />
        <Route path="/exercise" component={ExercisePage} />
        <Route path="/status" component={() => (
          <StatusPage
            handleSendMessage={handleSendMessage}
          />
        )} />
        <Route path="/developers" component={DevelopersPage} />
        <Route component={NotFound} />
      </Switch>
      <Toaster />
    </div>
  );
}

function NotFound() {
  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-gray-50">
      <Card className="w-full max-w-md mx-4">
        <CardContent className="pt-6">
          <div className="flex mb-4 gap-2">
            <AlertCircle className="h-8 w-8 text-red-500" />
            <h1 className="text-2xl font-bold text-gray-900">404 Page Not Found</h1>
          </div>
          <p className="mt-4 text-sm text-gray-600">
            Did you forget to add the page to the router?
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

export default App;