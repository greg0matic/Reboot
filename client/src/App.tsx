
import { Switch, Route, useLocation } from "wouter";
import { useHashLocation } from "./hooks/use-hash-location";
import { Card, CardContent } from "@/components/ui/card";
import { AlertCircle } from "lucide-react";
import { useState, useEffect } from "react";
import Home from "@/pages/Home";
import TrackingPage from "@/pages/TrackingPage";
import GoalsPage from "@/pages/GoalsPage";
import MyMealsPage from "@/pages/MyMealsPage";
import NutritionPage from "@/pages/NutritionPage";
import ExercisePage from "@/pages/ExercisePage";
import StatusPage from "@/pages/StatusPage";
import DevelopersPage from "@/pages/DevelopersPage";
import { Toaster } from './components/ui/toaster';

// Navigation history stack
const useNavigationStack = () => {
  const [stack, setStack] = useState<string[]>(['/status']);
  const [location, setLocation] = useHashLocation();

  useEffect(() => {
    if (location !== stack[stack.length - 1]) {
      setStack(prev => [...prev, location]);
    }
  }, [location]);

  const goBack = () => {
    if (stack.length > 1) {
      const newStack = stack.slice(0, -1);
      setStack(newStack);
      setLocation(newStack[newStack.length - 1]);
    }
  };

  return { stack, goBack };
};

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
  const { goBack } = useNavigationStack();

  return (
    <div className="app">
      <Switch hook={useHashLocation}>
        <Route path="/" component={() => <StatusPage onBack={goBack} />} />
        <Route path="/index.html" component={() => <StatusPage onBack={goBack} />} />
        <Route path="/tracking" component={() => <TrackingPage onBack={goBack} />} />
        <Route path="/goals" component={() => <GoalsPage onBack={goBack} />} />
        <Route path="/my-meals" component={() => <MyMealsPage onBack={goBack} />} />
        <Route path="/nutrition" component={() => <NutritionPage mealName="" onBack={goBack} />} />
        <Route path="/exercise" component={() => <ExercisePage onBack={goBack} />} />
        <Route path="/status" component={() => <StatusPage onBack={goBack} />} />
        <Route path="/developers" component={() => <DevelopersPage onBack={goBack} />} />
        <Route component={NotFound} />
      </Switch>
      <Toaster />
    </div>
  );
}

export default App;
