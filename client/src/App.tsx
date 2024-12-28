import { Switch, Route } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { AlertCircle } from "lucide-react";
import Home from "@/pages/Home";

// fallback 404 not found page
function NotFound() {
  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-background">
      <Card className="w-full max-w-md mx-4">
        <CardContent className="pt-6">
          <div className="flex mb-4 gap-2">
            <AlertCircle className="h-8 w-8 text-destructive" />
            <h1 className="text-2xl font-bold">404 Page Not Found</h1>
          </div>
          <p className="mt-4 text-sm text-muted-foreground">
            The page you're looking for doesn't exist.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

function App() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route component={NotFound} />
    </Switch>
  );
}

export default App;
import { Route } from 'wouter';
import { Brain, Bot, DumbbellIcon, UtensilsIcon, Target } from 'lucide-react';
import { Sidebar } from './components/ui/sidebar';
import Home from './pages/Home';
import GoalsPage from './pages/GoalsPage';
import NutritionPage from './pages/NutritionPage';
import ExercisePage from './pages/ExercisePage';

function App() {
  return (
    <div className="flex h-screen">
      <Sidebar className="hidden md:flex">
        <div className="flex flex-col gap-4 p-4">
          <a href="/" className="flex items-center gap-2 text-gray-700 hover:text-gray-900">
            <Brain size={24} />
            <span>Agent</span>
          </a>
          <a href="/assistant" className="flex items-center gap-2 text-gray-700 hover:text-gray-900">
            <Bot size={24} />
            <span>Assistant</span>
          </a>
          <a href="/goals" className="flex items-center gap-2 text-gray-700 hover:text-gray-900">
            <Target size={24} />
            <span>Goals</span>
          </a>
          <a href="/nutrition" className="flex items-center gap-2 text-gray-700 hover:text-gray-900">
            <UtensilsIcon size={24} />
            <span>Nutrition</span>
          </a>
          <a href="/exercise" className="flex items-center gap-2 text-gray-700 hover:text-gray-900">
            <DumbbellIcon size={24} />
            <span>Exercise</span>
          </a>
        </div>
      </Sidebar>
      <main className="flex-1 overflow-auto">
        <Route path="/" component={Home} />
        <Route path="/goals" component={GoalsPage} />
        <Route path="/nutrition" component={NutritionPage} />
        <Route path="/exercise" component={ExercisePage} />
      </main>
    </div>
  );
}

export default App;
