import React from 'react';
import {Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger} from '@/components/ui/dialog';
import {NavLink, Route} from "react-router-dom";
import Home from "@/pages/Home";
import MyMealsPage from "@/pages/MyMealsPage";
import TrackingPage from "@/pages/TrackingPage";
import GoalsPage from "@/pages/GoalsPage";
import NutritionPage from "@/pages/NutritionPage";
import ExercisePage from "@/pages/ExercisePage";
import DevelopersPage from "@/pages/DevelopersPage";
import PlanPage from "@/pages/PlanPage";

interface StatusPageProps {
  handleSendMessage: (message: string, showUserMessage?: boolean) => Promise<void>;
  setCurrentScreen: (screen: 'plan' | 'goals' | 'meal' | 'my_meals' | 'tracking' | 'nutrition' | 'exercise' | 'status' | 'developers') => void;
  onBack?: () => void;
}

export default function StatusPage({ handleSendMessage, setCurrentScreen, onBack }: StatusPageProps) {
  return (
    <div className="flex flex-col h-full bg-[#F2F6FC] [background-image:radial-gradient(#E2E7F3_1.5px,transparent_1.5px)] [background-size:16px_16px]">
      <div className="px-4 pt-4">
        {/* Header */}
        <div className="mb-8">
          <div className="relative flex justify-center">
            <img
              src="/menu_icon.png"
              alt="Menu"
              className="absolute left-0 w-8 h-8 mt-[6px]"
            />
            <img
              src="/logo_white_on_black.png"
              alt="Y Logo"
              className="w-[72px] h-[72px] mt-[6px]"
            />
            <img
              src="/notifications_icon.png"
              alt="Notifications"
              className="absolute right-0 w-8 h-8 mt-[6px]"
            />
          </div>
          <h2 className="text-[40px] text-black text-center mt-2">On a roll!</h2>
        </div>

        {/* Stats Grid */}
        <div className="flex gap-2 mb-2">
          {/* This Week Card */}
          <div className="flex-1 bg-blue-100 text-black px-4 pb-4 pt-2 rounded-xl">
            <div className="text-[12pt] font-semibold">This Week</div>
            <div className="text-[48pt] font-bold text-center leading-none">75<span className="text-[30pt] font-normal">%</span></div>
            <div className="text-[12pt] mb-2 text-center">deficit tracking</div>
          </div>

          {/* Next Week Card */}
          <div className="flex-1 bg-blue-100 text-black px-4 pb-4 pt-2 rounded-xl">
            <div className="text-[12pt] font-semibold">Next Week</div>
            <div className="text-[48pt] font-bold text-center leading-none">80<span className="text-[30pt] font-normal">%</span></div>
            <div className="text-[12pt] mb-2 text-center">deficit target</div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="flex justify-center gap-2">
            <Dialog>
              <DialogTrigger>
                <div className="bg-black hover:bg-gray-800 cursor-pointer text-white p-2 rounded-lg text-center w-[130px]">
                  Discuss a Meal
                </div>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Select Meal Type</DialogTitle>
                </DialogHeader>
                <div className="flex flex-col gap-2">
                  {['Breakfast', 'Lunch', 'Dinner', 'Snack', 'Dessert'].map((mealType) => (
                      <NavLink
                          key={mealType}
                          to={`/meal/${mealType}`}>
                          {mealType}
                      </NavLink>
                  ))}
                </div>
              </DialogContent>
            </Dialog>
            <div className="bg-black text-white p-3 rounded-lg w-[130px]">
              <div>Inspiration</div>
              <div className="text-sm">1 new, 2 unread</div>
            </div>
          </div>
        </div>

        <div className="text-blue-700 flex flex-col gap-3 mt-8">
          <NavLink to="/meals">Meals</NavLink>
          <NavLink to="/plan">plan</NavLink>
          <NavLink to="/tracking">tracking</NavLink>
          <NavLink to="/goals">goals</NavLink>
          <NavLink to="/nutrition">nutrition</NavLink>
          <NavLink to="/exercise">exercise</NavLink>
          <NavLink to="/developers">developers</NavLink>
        </div>
      </div>
    </div>
  );
}