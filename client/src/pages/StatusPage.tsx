import React, {useEffect} from 'react';
import {useNavigate, useLocation} from "react-router-dom";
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
  const [dateChecks, setDateChecks] = React.useState<{[key: string]: boolean}>({});
  const [weightOpen, setWeightOpen] = React.useState(false);
  const [breakfastOpen, setBreakfastOpen] = React.useState(false);
  const [lunchOpen, setLunchOpen] = React.useState(false);
  const [dinnerOpen, setDinnerOpen] = React.useState(false);
  const [snacksOpen, setSnacksOpen] = React.useState(false);
  const [consumedMeals, setConsumedMeals] = React.useState<{[key: string]: boolean}>({});
  const [weightLoggedToday, setWeightLoggedToday] = React.useState(false);
  const [weights, setWeights] = React.useState<{weight_kg: number}[]>([]);
  const [mealResponses, setMealResponses] = React.useState<any[]>([]);
  const { state } = useLocation();
  const [selectedDate, setSelectedDate] = React.useState(() => {
    if (state?.selectedDate) {
      return new Date(state.selectedDate);
    }
    return new Date();
  });
  const [endDate, setEndDate] = React.useState(new Date());
  const [updateTrigger, setUpdateTrigger] = React.useState(0); // Added state to trigger redraw

  React.useEffect(() => {
    const checkDailyStatus = async (date: Date) => {
      const startTime = new Date(date.getFullYear(), date.getMonth(), date.getDate());
      const endTime = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999);

      const [weightResponse, mealsResponse] = await Promise.all([
        authFetch(`/api/weights?startTime=${startTime.toISOString()}&endTime=${endTime.toISOString()}`),
        authFetch(`/api/consumed?startTime=${startTime.toISOString()}&endTime=${endTime.toISOString()}`)
      ]);

      const weights = weightResponse.ok ? await weightResponse.json() : [];
      const meals = mealsResponse.ok ? await mealsResponse.json() : [];

      const hasWeight = weights && Array.isArray(weights) && weights.length > 0;
      const hasBreakfast = Array.isArray(meals) && meals.some(meal => meal.mealType.toUpperCase() === 'BREAKFAST');
      const hasLunch = Array.isArray(meals) && meals.some(meal => meal.mealType.toUpperCase() === 'LUNCH');
      const hasDinner = Array.isArray(meals) && meals.some(meal => meal.mealType.toUpperCase() === 'DINNER');
      const hasSnacks = Array.isArray(meals) && meals.some(meal => meal.mealType.toUpperCase() === 'SNACKDESSERT');

      return hasWeight && hasBreakfast && hasLunch && hasDinner && hasSnacks;
    };

    const checkAllDates = async () => {
      const checks = {};
      for (let i = 6; i >= 0; i--) {
        const date = new Date(endDate);
        date.setDate(date.getDate() - (6 - i));
        checks[date.toDateString()] = await checkDailyStatus(date);
      }
      setDateChecks(checks);
    };

    checkAllDates();
  }, [authFetch, endDate, updateTrigger]);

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
          setWeights([]);
        } else {
          try {
            const weightsData = await weightResponse.json();
            setWeights(weightsData);
            setWeightLoggedToday(weightsData && weightsData.length > 0);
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
            setMealResponses(consumedMealsData);
            setConsumedMeals({
              breakfast: Array.isArray(consumedMealsData) && consumedMealsData.some(meal => meal.mealType.toUpperCase() === 'BREAKFAST'),
              lunch: Array.isArray(consumedMealsData) && consumedMealsData.some(meal => meal.mealType.toUpperCase() === 'LUNCH'),
              dinner: Array.isArray(consumedMealsData) && consumedMealsData.some(meal => meal.mealType.toUpperCase() === 'DINNER'),
              snackdessert: Array.isArray(consumedMealsData) && consumedMealsData.some(meal => meal.mealType.toUpperCase() === 'SNACKDESSERT')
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
  }, [authFetch, selectedDate, updateTrigger]); // Add selectedDate as dependency

  


  return (
    <div className="flex flex-col min-h-screen h-full bg-white">
      <div className="px-4 pt-4">
        {/* Header */}
        <div className="mb-0">
          <div className="relative flex justify-center">
            {/* <img
              src={`${import.meta.env.BASE_URL}menu_icon.png`}
              alt="Menu"
              className="absolute left-0 w-8 h-8 mt-[6px]"
            /> */}
            <img
              src={`${import.meta.env.BASE_URL}reboot_logo.png`}
              alt="Reboot Logo"
              className="w-[72px] h-[72px] mt-[6px]"
            />
            <img
              src={`${import.meta.env.BASE_URL}tracking_icon.png`}
              alt="Tracking"
              className="absolute right-0 w-[54px] h-[36px] mt-[6px] cursor-pointer"
              onClick={() => navigate('/tracking')}
            />
          </div>
        </div>

        {/* Date Navigation and Selector */}
        <div className="flex items-center justify-between">
          <img
            src={`${import.meta.env.BASE_URL}left_play.png`}
            alt="Previous Week"
            className="w-8 cursor-pointer"
            onClick={() => {
              const newDate = new Date(endDate);
              newDate.setDate(newDate.getDate() - 7);
              setEndDate(newDate);
              const newSelectedDate = new Date(selectedDate);
              newSelectedDate.setDate(newSelectedDate.getDate() - 7);
              setSelectedDate(newSelectedDate);
            }}
          />
          <img
            src={`${import.meta.env.BASE_URL}right_play.png`}
            alt="Next Week"
            className="w-8 cursor-pointer"
            onClick={() => {
              const newDate = new Date(endDate);
              newDate.setDate(newDate.getDate() + 7);
              const today = new Date();
              if (newDate <= today) {
                setEndDate(newDate);
                const newSelectedDate = new Date(selectedDate);
                newSelectedDate.setDate(newSelectedDate.getDate() + 7);
                setSelectedDate(newSelectedDate);
              }
            }}
          />
        </div>
        <div className="grid grid-cols-7 gap-1 py-2 mb-6 w-full bg-white">
          {[...Array(7)].map((_, i) => {
            const date = new Date(endDate);
            date.setDate(date.getDate() - (6 - i));
            const isToday = date.toDateString() === new Date().toDateString();
            const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
            const dayNum = date.getDate();

            return (
              <button
                key={i}
                className={`w-full flex flex-col items-center rounded-lg p-2 transition-all duration-200 ${
                  date.toDateString() === selectedDate.toDateString() 
                    ? 'bg-[#AECEEC] transform translate-y-2 shadow-md' 
                    : 'bg-gray-100 hover:bg-gray-200'
                }`}
                onClick={() => setSelectedDate(date)}
              >
                <div className="text-sm font-semibold">{dayName}</div>
                <div className="text-xl font-bold">{dayNum}</div>
                <img 
                  src={dateChecks[date.toDateString()] ? `${import.meta.env.BASE_URL}all_checked.png` : `${import.meta.env.BASE_URL}all_not_checked.png`}
                  alt={dateChecks[date.toDateString()] ? "checked" : "unchecked"}
                  className="w-4 h-4 mt-1"
                />
              </button>
            );
          })}
        </div>

        {/* Cards */}
        <div className="mt-2">

          <div className="space-y-2">
            <WeightCard
              isOpen={weightOpen}
              onToggle={() => {setWeightOpen(!weightOpen); setUpdateTrigger(updateTrigger + 1);}}
              authFetch={authFetch}
              checked={weightLoggedToday}
              selectedDate={selectedDate}
              onStatusChange={() => setUpdateTrigger(prev => prev + 1)}
              weight={weights?.[0]?.weight_kg}
            />
            <StatusCard
              mealType={MealType.BREAKFAST}
              title="Breakfast"
              isOpen={breakfastOpen}
              onToggle={() => {setBreakfastOpen(!breakfastOpen); setUpdateTrigger(updateTrigger + 1);}} // Trigger redraw
              authFetch={authFetch}
              checked={consumedMeals.breakfast}
              selectedDate={selectedDate}
              onStatusChange={() => setUpdateTrigger(prev => prev + 1)}
              calories={mealResponses?.find(m => m.mealType.toUpperCase() === 'BREAKFAST')?.calories}
            />
            <StatusCard
                mealType={MealType.LUNCH}
              title="Lunch"
              isOpen={lunchOpen}
              onToggle={() => {setLunchOpen(!lunchOpen); setUpdateTrigger(updateTrigger + 1);}} // Trigger redraw
              authFetch={authFetch}
              checked={consumedMeals.lunch}
              selectedDate={selectedDate}
              onStatusChange={() => setUpdateTrigger(prev => prev + 1)}
              calories={mealResponses?.find(m => m.mealType.toUpperCase() === 'LUNCH')?.calories}
            />
            <StatusCard
                mealType={MealType.DINNER}
              title="Dinner"
              isOpen={dinnerOpen}
              onToggle={() => {setDinnerOpen(!dinnerOpen); setUpdateTrigger(updateTrigger + 1);}} // Trigger redraw
              authFetch={authFetch}
              checked={consumedMeals.dinner}
              selectedDate={selectedDate}
              onStatusChange={() => setUpdateTrigger(prev => prev + 1)}
              calories={mealResponses?.find(m => m.mealType.toUpperCase() === 'DINNER')?.calories}
            />
            <StatusCard
                mealType={MealType.SNACKDESSERT}
              title="Snacks/Dessert"
              isOpen={snacksOpen}
              onToggle={() => {setSnacksOpen(!snacksOpen); setUpdateTrigger(updateTrigger + 1);}} // Trigger redraw
              authFetch={authFetch}
              checked={consumedMeals.snackdessert}
              selectedDate={selectedDate}
              onStatusChange={() => setUpdateTrigger(prev => prev + 1)}
              calories={mealResponses?.find(m => m.mealType.toUpperCase() === 'SNACKDESSERT')?.calories}
            />
          </div>

          {/* Today's Total Calories Card */}
          <div className={`w-full rounded-xl h-[48px] mt-2 ${
            weightLoggedToday && consumedMeals.breakfast && consumedMeals.lunch && consumedMeals.dinner && consumedMeals.snackdessert
              ? 'bg-gray-100' 
              : 'bg-blue_component'
          }`}>
            <div className="px-3 flex items-center justify-between w-full h-full">
              <div className="flex items-center">
                <img 
                  src={weightLoggedToday && consumedMeals.breakfast && consumedMeals.lunch && consumedMeals.dinner && consumedMeals.snackdessert ? `${import.meta.env.BASE_URL}checked_icon.png` : `${import.meta.env.BASE_URL}unchecked_black_icon.png`}
                  alt={weightLoggedToday && consumedMeals.breakfast && consumedMeals.lunch && consumedMeals.dinner && consumedMeals.snackdessert ? "Checked" : "Unchecked"}
                  className="w-8 h-8"
                />
                <span className="ml-2 text-base font-semibold text-black">
                  Today
                </span>
              </div>
              <div className="flex items-baseline">
                <span className="text-2xl font-medium text-black">
                  {Math.round(
                    (mealResponses?.reduce((sum, meal) => sum + (meal?.calories || 0), 0)) || 0
                  )}
                </span>
                <span className="ml-1 text-base font-semibold text-black">
                  cal
                </span>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}