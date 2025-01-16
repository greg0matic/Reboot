import { Switch, Route, useLocation } from "wouter";
import { useHashLocation } from "./hooks/use-hash-location";
import { Toaster } from './components/ui/toaster';
import TrackingPage from "@/pages/TrackingPage";
import GoalsPage from "@/pages/GoalsPage";
import MyMealsPage from "@/pages/MyMealsPage";
import NutritionPage from "@/pages/NutritionPage";
import ExercisePage from "@/pages/ExercisePage";
import StatusPage from "@/pages/StatusPage";
import DevelopersPage from "@/pages/DevelopersPage";
import Home from "@/pages/Home";

function App() {
  return (
    <div className="app min-h-screen bg-background">
      <Switch hook={useHashLocation} base="">
        <Route path="/" component={Home} />
        <Route path="/index.html" component={Home} />
        <Route path="/tracking" component={TrackingPage} />
        <Route path="/goals" component={GoalsPage} />
        <Route path="/my-meals" component={MyMealsPage} />
        <Route path="/nutrition" component={() => <NutritionPage mealName="" />} />
        <Route path="/exercise" component={ExercisePage} />
        <Route path="/status" component={StatusPage} />
        <Route path="/developers" component={DevelopersPage} />
        <Route component={Home} />
      </Switch>
      <Toaster />
    </div>
  );
}

export default App;