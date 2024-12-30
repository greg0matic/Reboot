import { Switch, Route } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { AlertCircle } from "lucide-react";
import Home from "@/pages/Home";
import TrackingPage from "@/pages/TrackingPage";
import GoalsPage from "@/pages/GoalsPage";
import MyMealsPage from "@/pages/MyMealsPage";
import NutritionPage from "@/pages/NutritionPage";
import ExercisePage from "@/pages/ExercisePage";
import GoalsPage from "@/pages/GoalsPage";
import MyMealsPage from "@/pages/MyMealsPage";
import NutritionPage from "@/pages/NutritionPage";
import ExercisePage from "@/pages/ExercisePage";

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
      <Route path="/tracking" component={TrackingPage} />
      <Route path="/goals" component={GoalsPage} />
      <Route path="/my-meals" component={MyMealsPage} />
      <Route path="/nutrition" component={NutritionPage} />
      <Route path="/exercise" component={ExercisePage} />
      <Route component={NotFound} />
    </Switch>
  );
}

export default App;