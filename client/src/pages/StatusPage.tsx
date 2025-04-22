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
  const [selectedDate, setSelectedDate] = React.useState(new Date());

  // Consolidate weight and meal checks into single algorithm
  React.useEffect(() => {
    const checkDailyMetrics = async () => {
      try {
        // Create dates in local timezone using selected date
        const startTime = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
        const endTime = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate(), 23, 59, 59, 999);

        // Fetch both weight and meal data in parallel
        const [weightResponse, mealsResponse] = await Promise.all([
          authFetch(`/api/weights?startTime=${startTime.toISOString()}&endTime=${endTime.toISOString()}`),
          authFetch(`/api/consumed?startTime=${startTime.toISOString()}&endTime=${endTime.toISOString()}`)
        ]);

        // Handle weight response
        if (!weightResponse.ok) {
          console.error('Weight fetch failed:', weightResponse.status);
          setWeightLoggedToday(false);
        } else {
          try {
            const weights = await weightResponse.json();
            setWeightLoggedToday(weights && weights.length > 0);
          } catch (error) {
            console.error('Error parsing weight response:', error);
            setWeightLoggedToday(false);
          }
        }

        // Handle meals response
        if (!mealsResponse.ok) {
          console.error('Meals fetch failed:', mealsResponse.status);
          setConsumedMeals({});
        } else {
          try {
            const consumedMealsData = await mealsResponse.json();
            console.log('Consumed meals response data:', consumedMealsData);
            setConsumedMeals({
              breakfast: consumedMealsData.some(meal => meal.mealType.toUpperCase() === 'BREAKFAST'),
              lunch: consumedMealsData.some(meal => meal.mealType.toUpperCase() === 'LUNCH'),
              dinner: consumedMealsData.some(meal => meal.mealType.toUpperCase() === 'DINNER'),
              snackdessert: consumedMealsData.some(meal => meal.mealType.toUpperCase() === 'SNACKDESSERT')
            });
          } catch (error) {
            console.error('Error parsing meals response:', error);
            setConsumedMeals({});
          }
        }
      } catch (error) {
        console.error('Error checking daily metrics:', error);
      }
    };

    checkDailyMetrics();
  }, [authFetch, selectedDate]); // Add selectedDate as dependency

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
      startTime.setDate(startTime.getDate() - 6); 
      startTime.setHours(0, 0, 0, 0);

      console.log('Status Page Date Range:', {
        start: startTime.toLocaleString(),
        end: endTime.toLocaleString(),
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
      });

      const data = await authFetch(`/api/nutrition/week?startTime=${startTime.toISOString()}&endTime=${endTime.toISOString()}`);
      const response = await data.json() as NutritionWeekResponse;
      setNutritionWeek(response);
    };

    fetchData();
  }, [authFetch]); // Add authFetch as dependency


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
              {nutritionWeek?.baselineCalories && nutritionWeek?.dailyCalories ? 
                Math.abs(Math.round(nutritionWeek.baselineCalories - (nutritionWeek.dailyCalories.reduce((a, b) => a + b, 0) / 7) - 1500)) : 0}
              <span className="text-[28px] font-normal">cal</span>
            </div>
            <div className="text-[12px] mb-1 text-center">
              {nutritionWeek?.baselineCalories && nutritionWeek?.dailyCalories 
                ? (nutritionWeek.baselineCalories - (nutritionWeek.dailyCalories.reduce((a, b) => a + b, 0) / 7) - 1500) > 0 
                  ? `below target (${nutritionWeek.baselineCalories - 1500})` 
                  : `above target (${nutritionWeek.baselineCalories - 1500})`
                : ''}
            </div>
          </div>

          {/* Next Week Card */}
          <div className="flex-1 bg-blue_component text-black px-4 pb-0.5 pt-1 rounded-xl">
            <div className="text-[48px] font-bold text-center leading-none">1.2<span className="text-[28px] font-normal">lbs</span></div>
            <div className="text-[12px] mb-1 text-center">lost this week</div>
          </div>
        </div>
        </div>

        {/* Date Selector */}
        <div className="grid grid-cols-7 gap-1 py-2 mb-2 w-full">
          {[...Array(7)].map((_, i) => {
            const date = new Date();
            date.setDate(date.getDate() - (6 - i));
            const isToday = i === 6;
            const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
            const dayNum = date.getDate();

            const allItemsChecked = weightLoggedToday && 
              consumedMeals.breakfast && 
              consumedMeals.lunch && 
              consumedMeals.dinner && 
              consumedMeals.snackdessert;

            return (
              <button
                key={i}
                className={`w-full flex flex-col items-center rounded-lg p-2 ${
                  date.toDateString() === selectedDate.toDateString() ? 'bg-blue-200' : 'bg-gray-100'
                }`}
                onClick={() => {
                  const newDate = new Date();
                  newDate.setDate(newDate.getDate() - (6 - i));
                  setSelectedDate(newDate);
                }}
              >
                <div className="text-sm font-semibold">{dayName}</div>
                <div className="text-xl font-bold">{dayNum}</div>
                <img 
                  src={allItemsChecked ? "/checked_black_icon.png" : "/unchecked_icon.png"}
                  alt={allItemsChecked ? "checked" : "unchecked"}
                  className="w-4 h-4 mt-1"
                />
              </button>
            );
          })}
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
              selectedDate={selectedDate}
            />
            <StatusCard
              mealType={MealType.BREAKFAST}
              title="Breakfast"
              isOpen={breakfastOpen}
              onToggle={() => setBreakfastOpen(!breakfastOpen)}
              authFetch={authFetch}
              checked={consumedMeals.breakfast}
              selectedDate={selectedDate}
            />
            <StatusCard
                mealType={MealType.LUNCH}
              title="Lunch"
              isOpen={lunchOpen}
              onToggle={() => setLunchOpen(!lunchOpen)}
              authFetch={authFetch}
              checked={consumedMeals.lunch}
              selectedDate={selectedDate}
            />
            <StatusCard
                mealType={MealType.DINNER}
              title="Dinner"
              isOpen={dinnerOpen}
              onToggle={() => setDinnerOpen(!dinnerOpen)}
              authFetch={authFetch}
              checked={consumedMeals.dinner}
              selectedDate={selectedDate}
            />
            <StatusCard
                mealType={MealType.SNACKDESSERT}
              title="Snacks/Dessert"
              isOpen={snacksOpen}
              onToggle={() => setSnacksOpen(!snacksOpen)}
              authFetch={authFetch}
              checked={consumedMeals.snackdessert}
              selectedDate={selectedDate}
            />
          </div>
        </div>

      </div>
    </div>
  );
}