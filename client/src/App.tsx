import { useState } from 'react';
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
  const [currentScreen, setCurrentScreen] = useState('status');

  const renderScreen = () => {
    switch (currentScreen) {
      case 'tracking':
        return <TrackingPage />;
      case 'goals':
        return <GoalsPage />;
      case 'my_meals':
        return <MyMealsPage />;
      case 'nutrition':
        return <NutritionPage mealName="" />;
      case 'exercise':
        return <ExercisePage />;
      case 'status':
        return <StatusPage handleSendMessage={async () => {}} setCurrentScreen={setCurrentScreen} />;
      case 'developers':
        return <DevelopersPage setCurrentScreen={setCurrentScreen} />;
      case 'meal':
        return <Home setCurrentScreen={setCurrentScreen} />;
      default:
        return <StatusPage handleSendMessage={async () => {}} setCurrentScreen={setCurrentScreen} />;
    }
  };

  return (
    <div className="app min-h-screen bg-background">
      {renderScreen()}
      <Toaster />
    </div>
  );
}

export default App;