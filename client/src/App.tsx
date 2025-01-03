import { Switch, Route } from "wouter";
import { useHashLocation } from "./hooks/use-hash-location";
import { Card, CardContent } from "@/components/ui/card";
import { AlertCircle } from "lucide-react";
import Home from "@/pages/Home";
import TrackingPage from "@/pages/TrackingPage";
import GoalsPage from "@/pages/GoalsPage";
import MyMealsPage from "@/pages/MyMealsPage";
import NutritionPage from "@/pages/NutritionPage";
import ExercisePage from "@/pages/ExercisePage";
import { Toaster } from './components/ui/toaster'; // Added import for Toaster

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
    <div className="app"> {/* Assuming this div was already present */}
      <Switch hook={useHashLocation}>
        <Route path="/" component={Home} />
        <Route path="/index.html" component={Home} />
        <Route path="/tracking" component={TrackingPage} />
        <Route path="/goals" component={GoalsPage} />
        <Route path="/my-meals" component={MyMealsPage} />
        <Route path="/nutrition" component={NutritionPage} />
        <Route path="/exercise" component={ExercisePage} />
        <Route component={NotFound} />
      </Switch>
      <Toaster /> {/* Added Toaster component */}
    </div>
  );
}

export default App;