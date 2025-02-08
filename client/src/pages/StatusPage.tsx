
import React from 'react';
import {Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger} from '@/components/ui/dialog';
import {NavLink, Route} from "react-router-dom";

interface StatusPageProps {
  handleSendMessage: (message: string, showUserMessage?: boolean) => Promise<void>;
  setCurrentScreen: (screen: 'plan' | 'goals' | 'meal' | 'my_meals' | 'tracking' | 'nutrition' | 'exercise' | 'status' | 'developers') => void;
  onBack?: () => void;
}

export default function StatusPage({ handleSendMessage, setCurrentScreen, onBack }: StatusPageProps) {
  const [dinnerOpen, setDinnerOpen] = React.useState(false);
  return (
    <div className="flex flex-col h-full bg-[#F2F6FC] [background-image:radial-gradient(#E2E7F3_1.5px,transparent_1.5px)] [background-size:16px_16px]">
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
        <div className="mt-4">
          <div className="text-[12px] font-semibold mb-1 text-left text-black">This Week</div>
          <div className="flex gap-2 mb-2">
          {/* Current Week Card */}
          <div className="flex-1 bg-blue-100 text-black px-4 pb-0.5 pt-1 rounded-xl">
            <div className="text-[48px] font-bold text-center leading-none">75<span className="text-[28px] font-normal">%</span></div>
            <div className="text-[12px] mb-1 text-center">deficit tracking</div>
          </div>

          {/* Next Week Card */}
          <div className="flex-1 bg-blue-100 text-black px-4 pb-0.5 pt-1 rounded-xl">
            <div className="text-[48px] font-bold text-center leading-none">1.2<span className="text-[28px] font-normal">lbs</span></div>
            <div className="text-[12px] mb-1 text-center">lost this week</div>
          </div>
        </div>
        </div>

        {/* Dinner Card */}
        <div 
          onClick={() => setDinnerOpen(!dinnerOpen)}
          className={`w-full rounded-xl transition-all duration-300 cursor-pointer ${
            dinnerOpen 
              ? 'bg-blue-100 h-[100px]' 
              : 'bg-black h-[40px]'
          }`}
        >
          <div className="p-3 flex justify-between items-center">
            <span className={dinnerOpen ? 'text-black' : 'text-white'}>
              Dinner
            </span>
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
