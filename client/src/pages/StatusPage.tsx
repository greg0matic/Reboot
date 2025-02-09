
import React from 'react';
import {Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger} from '@/components/ui/dialog';
import {NavLink, Route} from "react-router-dom";
import { StatusCard } from '@/components/ui/StatusCard';

interface StatusPageProps {
  handleSendMessage: (message: string, showUserMessage?: boolean) => Promise<void>;
  setCurrentScreen: (screen: 'plan' | 'goals' | 'meal' | 'my_meals' | 'tracking' | 'nutrition' | 'exercise' | 'status' | 'developers') => void;
  onBack?: () => void;
}

export default function StatusPage({ handleSendMessage, setCurrentScreen, onBack }: StatusPageProps) {
  const [breakfastOpen, setBreakfastOpen] = React.useState(false);
  const [lunchOpen, setLunchOpen] = React.useState(false);
  const [dinnerOpen, setDinnerOpen] = React.useState(false);
  return (
    <div className="flex flex-col min-h-screen h-full bg-blue_component [background-image:radial-gradient(#E2E7F3_1.5px,transparent_1.5px)] [background-size:16px_16px]">
      <div className="px-4 pt-4">
        {/* Header */}
        <div className="mb-4">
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
          <h2 className="text-[40px] text-black text-center mt-2 font-normal">On a roll!</h2>
        </div>

        {/* Stats Section */}
        <div className="mt-2">
          <div className="text-[12px] font-semibold mb-1 text-left text-black">This Week</div>
          <div className="flex gap-2 mb-2">
          {/* Current Week Card */}
          <div className="flex-1 bg-blue_component text-black px-4 pb-0.5 pt-1 rounded-xl">
            <div className="text-[48px] font-bold text-center leading-none">75<span className="text-[28px] font-normal">%</span></div>
            <div className="text-[12px] mb-1 text-center">deficit tracking</div>
          </div>

          {/* Next Week Card */}
          <div className="flex-1 bg-blue_component text-black px-4 pb-0.5 pt-1 rounded-xl">
            <div className="text-[48px] font-bold text-center leading-none">1.2<span className="text-[28px] font-normal">lbs</span></div>
            <div className="text-[12px] mb-1 text-center">lost this week</div>
          </div>
        </div>
        </div>

        {/* Meal Cards */}
        <div className="mt-2">
          <div className="text-[12px] font-semibold mb-1 text-left text-black">Today</div>
          <div className="space-y-2">
          <StatusCard 
            title="Breakfast"
            isOpen={breakfastOpen}
            onToggle={() => setBreakfastOpen(!breakfastOpen)}
          />
          <StatusCard 
            title="Lunch"
            isOpen={lunchOpen}
            onToggle={() => setLunchOpen(!lunchOpen)}
          />
          <StatusCard 
            title="Dinner"
            isOpen={dinnerOpen}
            onToggle={() => setDinnerOpen(!dinnerOpen)}
          />
          </div>
        </div>

      </div>
    </div>
  );
}
