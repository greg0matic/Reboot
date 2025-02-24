import React, {useEffect, useState} from 'react';
import {useNavigate} from "react-router-dom";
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
  const [consumedMeals, setConsumedMeals] = React.useState<{[key: string]: boolean}>({});
  const [metrics, setMetrics] = useState<{[key: string]: number}>({});

  useEffect(() => {
    const fetchConsumedMeals = async () => {
      const today = new Date();
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);
      yesterday.setHours(0, 0, 0, 0);

      try {
        const response = await authFetch(`/api/nutrition/week?startTime=${yesterday.toISOString()}&endTime=${today.toISOString()}`);
        const data = await response.json();

        const consumed: {[key: string]: boolean} = {
          breakfast: false,
          lunch: false,
          dinner: false
        };

        const metrics: {[key: string]: number} = {
          breakfast: 0,
          lunch: 0,
          dinner: 0
        };

        if (data?.dailyMetricsByType) {
          Object.entries(data.dailyMetricsByType).forEach(([type, entries]: [string, any]) => {
            if (entries && entries.length > 0) {
              consumed[type] = true;
              metrics[type] = entries[0]?.calories || 0;
            }
          });
        }

        setConsumedMeals(consumed);
        setMetrics(metrics);
      } catch (error) {
        console.error('Error fetching consumed meals:', error);
      }
    };

    fetchConsumedMeals();
  }, [authFetch]);

  return (
    <div className="flex flex-col h-full bg-[#F5F5F5] [background-image:radial-gradient(#E0E0E0_1.5px,transparent_1.5px)] [background-size:16px_16px]">
      <div className="p-4 border-b border-gray-200 bg-white/80 backdrop-blur-sm">
        <h1 className="text-2xl font-bold text-gray-900">Today's Meals</h1>
        <p className="text-sm text-gray-500 mt-1">Track your meals and stay on top of your nutrition goals</p>
      </div>
      <div className="flex-1 overflow-y-auto p-4">
        <div className="space-y-4">
          <StatusCard
            title="Breakfast"
            onToggle={() => setBreakfastOpen(!breakfastOpen)}
            authFetch={authFetch}
            checked={consumedMeals.breakfast}
            calories={metrics.breakfast}
          />
          <StatusCard
            title="Lunch"
            onToggle={() => setLunchOpen(!lunchOpen)}
            authFetch={authFetch}
            checked={consumedMeals.lunch}
            calories={metrics.lunch}
          />
          <StatusCard
            title="Dinner"
            onToggle={() => setDinnerOpen(!dinnerOpen)}
            authFetch={authFetch}
            checked={consumedMeals.dinner}
            calories={metrics.dinner}
          />
        </div>
      </div>
    </div>
  );
}