import React, {useEffect} from 'react';
import {useNavigate} from "react-router-dom";
import {StatusCard} from '@/components/ui/StatusCard';
import {WeightCard} from '@/components/ui/WeightCard';
import {MealType, NutritionWeekResponse} from "../../../shared/schema";

interface StatusPageProps {
  handleSendMessage: (message: string, showUserMessage?: boolean) => Promise<void>;
  onBack?: () => void;
  authFetch: any; //Added to resolve type error, needs proper typing
}

export default function StatusPage({ handleSendMessage, onBack, authFetch}: StatusPageProps) {
  const navigate = useNavigate();
  const [weightOpen, setWeightOpen] = React.useState(false);
  const [breakfastOpen, setBreakfastOpen] = React.useState(false);
  const [lunchOpen, setLunchOpen] = React.useState(false);
  const [dinnerOpen, setDinnerOpen] = React.useState(false);
  const [snacksOpen, setSnacksOpen] = React.useState(false);
  const [nutritionWeek, setNutritionWeek] = React.useState<NutritionWeekResponse>();
  const [consumedMeals, setConsumedMeals] = React.useState<{[key: string]: boolean}>({});
  const [weightLoggedToday, setWeightLoggedToday] = React.useState(false);
  
  // Check if weight was logged today
  React.useEffect(() => {
    const checkWeightLogged = async () => {
      try {
        // Get today's date at midnight in local timezone
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        // If nutritionWeek data is available and has weight data
        if (nutritionWeek && nutritionWeek.dailyWeights) {
          // Get today's index in the week data
          const todayIndex = nutritionWeek.dailyWeights.length - 1;
          const startDate = new Date(nutritionWeek.startTime);
          const todayDate = new Date();
          
          // Only mark as logged if the weight exists for today's date
          if (todayIndex >= 0 && 
              startDate.getDate() + todayIndex === todayDate.getDate() && 
              nutritionWeek.dailyWeights[todayIndex] !== null) {
            setWeightLoggedToday(true);
            return;
          }
        }
        
        setWeightLoggedToday(false);
      } catch (error) {
        console.error("Error checking if weight was logged today:", error);
        setWeightLoggedToday(false);
      }
    };
    
    checkWeightLogged();
  }, [nutritionWeek]);

  useEffect(() => {
    const fetchData = async () => {
      // Get yesterday's date as the end date for current week
      const today = new Date();
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);
      yesterday.setHours(23, 59, 59, 999);
      
      // Current week data (8 days ago up to yesterday)
      const endTime = yesterday;
      
      const startTime = new Date(endTime);
      startTime.setDate(startTime.getDate() - 7); // 8 days ago from today = 7 days before yesterday
      startTime.setHours(0, 0, 0, 0);
      
      console.log('Status Page Date Range:', {
        start: startTime.toISOString(),
        end: endTime.toISOString()
      });
      
      const data = await authFetch(`/api/nutrition/week?startTime=${startTime.toISOString()}&endTime=${endTime.toISOString()}`);
      const response = await data.json() as NutritionWeekResponse;
      setNutritionWeek(response);
    };

    fetchData();
  }, [authFetch]); // Add authFetch as dependency

  useEffect(() => {
    const fetchConsumedMeals = async () => {
      const startTime = new Date();
      startTime.setHours(0, 0, 0, 0);
      const endTime = new Date();
      endTime.setHours(23, 59, 59, 999);

      try {
        const response = await authFetch(`/api/nutrition/week?startTime=${startTime.toISOString()}&endTime=${endTime.toISOString()}`);
        const data = await response.json();

        const consumed: {[key: string]: boolean} = {};
        if (data.dailyMetricsByType) {
          consumed.breakfast = !!data.dailyMetricsByType.breakfast?.[0];
          consumed.lunch = !!data.dailyMetricsByType.lunch?.[0];
          consumed.dinner = !!data.dailyMetricsByType.dinner?.[0];
        }
        setConsumedMeals(consumed);
      } catch (error) {
        console.error('Error fetching consumed meals:', error);
        setConsumedMeals({
          breakfast: false,
          lunch: false,
          dinner: false
        });
      }
    };

    fetchConsumedMeals();
  }, [authFetch]);

  return (
    <div className="flex flex-col min-h-screen h-full bg-white">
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
          <div className="text-[12px] font-semibold mb-1 text-left text-black">Last 7 Days</div>
          <div className="flex gap-2 mb-2">
          {/* Current Week Card */}
          <div 
            onClick={() => navigate('/tracking')}
            className="flex-1 bg-blue_component text-black px-4 pb-0.5 pt-1 rounded-xl cursor-pointer hover:opacity-90 transition-opacity"
          >
            <div className="text-[48px] font-bold text-center leading-none">
              {nutritionWeek?.dailyCalories ? Math.round(nutritionWeek.dailyCalories.reduce((a, b) => a + b, 0) / 7) : 0}
              <span className="text-[28px] font-normal">cal</span>
            </div>
            <div className="text-[12px] mb-1 text-center">daily average
            </div>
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
            <WeightCard
              isOpen={weightOpen}
              onToggle={() => setWeightOpen(!weightOpen)}
              authFetch={authFetch}
              checked={weightLoggedToday}
            />
            <StatusCard
                mealType={MealType.BREAKFAST}
              title="Breakfast"
              isOpen={breakfastOpen}
              onToggle={() => setBreakfastOpen(!breakfastOpen)}
              authFetch={authFetch}
              checked={consumedMeals.breakfast}
            />
            <StatusCard
                mealType={MealType.LUNCH}
              title="Lunch"
              isOpen={lunchOpen}
              onToggle={() => setLunchOpen(!lunchOpen)}
              authFetch={authFetch}
              checked={consumedMeals.lunch}
            />
            <StatusCard
                mealType={MealType.DINNER}
              title="Dinner"
              isOpen={dinnerOpen}
              onToggle={() => setDinnerOpen(!dinnerOpen)}
              authFetch={authFetch}
              checked={consumedMeals.dinner}
            />
            <StatusCard
                mealType={MealType.SNACKDESSERT}
              title="Snacks/Dessert"
              isOpen={snacksOpen}
              onToggle={() => setSnacksOpen(!snacksOpen)}
              authFetch={authFetch}
              checked={consumedMeals.snacks}
            />
          </div>
        </div>

      </div>
    </div>
  );
}