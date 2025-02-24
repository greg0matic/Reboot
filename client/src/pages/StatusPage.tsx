import React, {useEffect, useState} from 'react';
import {Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger} from '@/components/ui/dialog';
import {NavLink, Route, useNavigate} from "react-router-dom";
import { StatusCard } from '@/components/ui/StatusCard';
import {NutritionWeekResponse} from "../../../shared/schema";
import { useAuth } from '../hooks/useAuth';

interface StatusPageProps {
  handleSendMessage: (message: string, showUserMessage?: boolean) => Promise<void>;
  onBack?: () => void;
  authFetch: any; 
}

export default function StatusPage({ handleSendMessage, onBack, authFetch}: StatusPageProps) {
  const { authFetch: authFetchFromUseAuth } = useAuth(); //Using useAuth hook for authFetch
  const [consumedMeals, setConsumedMeals] = useState<{[key: string]: boolean}>({});
  const [yesterdayMetrics, setYesterdayMetrics] = useState<{[key: string]: number}>({});

  useEffect(() => {
    const fetchConsumedMeals = async () => {
      try {
        const today = new Date();
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);

        const response = await authFetchFromUseAuth(`/api/nutrition/week?startTime=${yesterday.toISOString()}&endTime=${today.toISOString()}`);
        const data: NutritionWeekResponse = await response.json();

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
  }, [authFetchFromUseAuth]);

  return (
    <div className="p-4">
      <h1 className="text-2xl font-bold mb-4">Status</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {Object.entries(consumedMeals).map(([meal, isConsumed]) => (
          <div key={meal} className="bg-white p-4 rounded-lg shadow">
            <h2 className="text-lg font-semibold capitalize">{meal}</h2>
            <p>{isConsumed ? 'Consumed' : 'Not consumed'}</p>
            <p>{yesterdayMetrics[meal]} calories</p>
          </div>
        ))}
      </div>
    </div>
  );
}