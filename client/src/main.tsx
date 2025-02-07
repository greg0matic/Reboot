import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "./lib/queryClient";
import { Toaster } from "@/components/ui/toaster";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import "./index.css";
import Home from "@/pages/Home";
import StatusPage from "@/pages/StatusPage";
import MyMealsPage from "@/pages/MyMealsPage";
import TrackingPage from "@/pages/TrackingPage";
import GoalsPage from "@/pages/GoalsPage";
import NutritionPage from "@/pages/NutritionPage";
import ExercisePage from "@/pages/ExercisePage";
import DevelopersPage from "@/pages/DevelopersPage";
import PlanPage from "@/pages/PlanPage";

// Find root element
const rootElement = document.getElementById("root");
if (!rootElement) {
  throw new Error("Failed to find root element");
}

const root = createRoot(rootElement);
  // <StrictMode>
root.render(
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<StatusPage />}/>
                <Route path="/meal/:mealType" element={<Home />}/>
                <Route path="/meals" element={<MyMealsPage />}/>
                <Route path="/tracking" element={<TrackingPage />}/>
                <Route path="/goals" element={<GoalsPage />}/>
                <Route path="/nutrition" element={<NutritionPage />}/>
                <Route path="/exercise" element={<ExercisePage />}/>
                <Route path="/developers" element={<DevelopersPage />}/>
                <Route path="/plan" element={<PlanPage />}/>
            </Routes>
          {/*<App />*/}
          <Toaster />
        </BrowserRouter>
      </QueryClientProvider>
    </ErrorBoundary>
);
  // </StrictMode>
