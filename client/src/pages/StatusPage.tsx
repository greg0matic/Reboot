import React, {useEffect, useState} from 'react';
import {Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger} from '@/components/ui/dialog';
import {NavLink, Route, useNavigate} from "react-router-dom";
import { StatusCard } from '@/components/ui/StatusCard';
import {NutritionWeekResponse} from "../../../shared/schema";

interface StatusPageProps {
  handleSendMessage: (message: string, showUserMessage?: boolean) => Promise<void>;
  onBack?: () => void;
  authFetch: any; 
}

export default function StatusPage({ handleSendMessage, onBack, authFetch}: StatusPageProps) {
  const navigate = useNavigate();
  const [breakfastOpen, setBreakfastOpen] = React.useState(false);
  const [lunchOpen, setLunchOpen] = React.useState(false);
  const [dinnerOpen, setDinnerOpen] = React.useState(false);
  const [nutritionWeek, setNutritionWeek] = React.useState<NutritionWeekResponse>();
  const [consumedMeals, setConsumedMeals] = React.useState<{[key: string]: boolean}>({});
  const [weekData, setWeekData] = useState<NutritionWeekResponse | null>(null);
  const [yesterdayMetrics, setYesterdayMetrics] = useState<{breakfast?: number, lunch?: number, dinner?: number} | null>(null);


  useEffect(() => {
    const fetchData = async () => {
      const startTime = new Date();
      startTime.setDate(startTime.getDate() - 7);
      const endTime = new Date();
      const data = await authFetch(`/api/nutrition/week?startTime=${startTime.toISOString()}&endTime=${endTime.toISOString()}`);
      const response = await data.json() as NutritionWeekResponse;
      setNutritionWeek(response);
      setWeekData(response); 
    };

    fetchData();
  }, [authFetch]);

  useEffect(() => {
    const fetchConsumedMeals = async () => {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      yesterday.setHours(0, 0, 0, 0);

      try {
        const response = await authFetch(`/api/nutrition/week?startTime=${yesterday.toISOString()}&endTime=${today.toISOString()}`);
        const data = await response.json();

        const consumed: {[key: string]: boolean} = {};
        const metrics: {[key: string]: number} = {};
        
        if (data?.dailyMetricsByType) {
          consumed.breakfast = !!data.dailyMetricsByType.breakfast?.[0];
          consumed.lunch = !!data.dailyMetricsByType.lunch?.[0];
          consumed.dinner = !!data.dailyMetricsByType.dinner?.[0];

          metrics.breakfast = data.dailyMetricsByType.breakfast?.[0]?.calories || 0;
          metrics.lunch = data.dailyMetricsByType.lunch?.[0]?.calories || 0;
          metrics.dinner = data.dailyMetricsByType.dinner?.[0]?.calories || 0;
        }
        
        setConsumedMeals(consumed);
        setYesterdayMetrics(metrics);
      } catch (error) {
        console.error('Error fetching consumed meals:', error);
      }
    };

    fetchConsumedMeals();
  }, [authFetch]);

  return (
    <div className="flex flex-col min-h-screen h-full bg-[#F5F5F5] [background-image:radial-gradient(#E0E0E0_1.5px,transparent_1.5px)] [background-size:16px_16px]">
      <div className="px-4 pt-4">
        <div className="mb-4">
          <div className="relative flex justify-center">
            <img src="/menu_icon.png" alt="Menu" className="absolute left-0 w-8 h-8 mt-[6px]" />
            <img src="/logo_white_on_black.png" alt="Y Logo" className="w-[72px] h-[72px] mt-[6px]" />
            <img src="/notifications_icon.png" alt="Notifications" className="absolute right-0 w-8 h-8 mt-[6px]" />
          </div>
          <h2 className="text-[40px] text-black text-center mt-2 font-normal">On a roll!</h2>
        </div>

        <div className="mt-2">
          <div className="text-[12px] font-semibold mb-1 text-left text-black">Last 7 Days</div>
          <div className="flex gap-2 mb-2">
            <div onClick={() => navigate('/tracking')} className="flex-1 bg-blue_component text-black px-4 pb-0.5 pt-1 rounded-xl cursor-pointer hover:opacity-90 transition-opacity">
              <div className="text-[48px] font-bold text-center leading-none">
                {nutritionWeek?.dailyCalories ? Math.round(nutritionWeek.dailyCalories.reduce((a, b) => a + b, 0) / 7) : 0}
                <span className="text-[28px] font-normal">cal</span>
              </div>
              <div className="text-[12px] mb-1 text-center">daily average</div>
            </div>
            <div className="flex-1 bg-blue_component text-black px-4 pb-0.5 pt-1 rounded-xl">
              <div className="text-[48px] font-bold text-center leading-none">1.2<span className="text-[28px] font-normal">lbs</span></div>
              <div className="text-[12px] mb-1 text-center">lost this week</div>
            </div>
          </div>
        </div>

        <div className="mt-2">
          <div className="text-[12px] font-semibold mb-1 text-left text-black">Yesterday</div> {/* Changed to Yesterday */}
          <div className="space-y-2">
            <StatusCard 
              title="Breakfast"
              isOpen={breakfastOpen}
              onToggle={() => setBreakfastOpen(!breakfastOpen)}
              authFetch={authFetch}
              checked={consumedMeals.breakfast}
              calories={yesterdayMetrics?.breakfast} /* Use yesterdayMetrics */
            />
            <StatusCard 
              title="Lunch"
              isOpen={lunchOpen}
              onToggle={() => setLunchOpen(!lunchOpen)}
              authFetch={authFetch}
              checked={consumedMeals.lunch}
              calories={yesterdayMetrics?.lunch} /* Use yesterdayMetrics */
            />
            <StatusCard 
              title="Dinner"
              isOpen={dinnerOpen}
              onToggle={() => setDinnerOpen(!dinnerOpen)}
              authFetch={authFetch}
              checked={consumedMeals.dinner}
              calories={yesterdayMetrics?.dinner} /* Use yesterdayMetrics */
            />
          </div>
        </div>
      </div>
    </div>
  );
}