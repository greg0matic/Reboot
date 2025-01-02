
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine, ResponsiveContainer } from 'recharts';
import { Button } from './ui/button';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';

interface CalorieData {
  day: string;
  date: string;
  calories: number;
  target: number;
}

const getStartOfWeek = (date: Date): Date => {
  const day = date.getDay();
  const diff = (day + 1) % 7; // Make Saturday the first day
  return new Date(date.setDate(date.getDate() - diff));
};

const fetchWeekData = async (startDate: Date): Promise<CalorieData[]> => {
  const endDate = new Date(startDate);
  endDate.setDate(endDate.getDate() + 6);
  
  const response = await fetch(`/api/meals?start=${startDate.toISOString()}&end=${endDate.toISOString()}`);
  const meals = await response.json();
  
  const days = ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
  return days.map((day, index) => {
    const date = new Date(startDate);
    date.setDate(date.getDate() + index);
    const dateStr = date.toISOString().split('T')[0];
    
    const dayMeals = meals.filter((meal: any) => 
      meal.date.startsWith(dateStr)
    );
    
    const totalCalories = dayMeals.reduce((sum: number, meal: any) => {
      const components = JSON.parse(meal.components);
      return sum + components.reduce((mealSum: number, comp: any) => 
        mealSum + (comp.metrics?.calories || 0), 0);
    }, 0);

    return {
      day,
      date: dateStr,
      calories: totalCalories || 0,
      target: 1000
    };
  });
};

export function CalorieHistory() {
  const [currentWeekStart, setCurrentWeekStart] = useState(getStartOfWeek(new Date()));
  
  const { data = [], isLoading } = useQuery({
    queryKey: ['calories', currentWeekStart.toISOString()],
    queryFn: () => fetchWeekData(currentWeekStart)
  });

  const navigateWeek = (direction: 'prev' | 'next') => {
    const newDate = new Date(currentWeekStart);
    newDate.setDate(newDate.getDate() + (direction === 'next' ? 7 : -7));
    setCurrentWeekStart(newDate);
  };

  const getEndOfWeek = (date: Date): Date => {
    const endDate = new Date(date);
    endDate.setDate(endDate.getDate() + 6);
    return endDate;
  };

  const formatDateRange = () => {
    const endDate = getEndOfWeek(currentWeekStart);
    return `${currentWeekStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – ${endDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
  };

  return (
    <div className="w-full h-[450px] bg-white rounded-lg p-4">
      <div className="relative w-full h-[calc(100%-80px)]">
        <div className="absolute inset-0">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 20, right: 0, left: 0, bottom: 50 }}>
              <XAxis 
                dataKey="day" 
                axisLine={false}
                tickLine={false}
                tick={(props) => {
                  const { x, y, payload } = props;
                  return (
                    <g transform={`translate(${x},${y})`}>
                      <circle cx="0" cy="20" r="12" fill="#e5e7eb" />
                      <text x="0" y="24" textAnchor="middle" fill="#666" fontSize="12">
                        {payload.value[0]}
                      </text>
                    </g>
                  );
                }}
              />
              <Bar
                dataKey={(data) => (data.calories > 1000 ? 0 : data.calories-1000)}
                fill="#E5E7EB"
                barSize={30}
                radius={(props) => {
                  const diff = props.payload.calories - 1000;
                  if (diff === 0) return [0, 0, 0, 0];
                  return diff > 0 ? [15, 15, 0, 0] : [0, 0, 15, 15];
                }}
                yAxisId="calories"
              />
              <YAxis yAxisId="calories" domain={[-1000, 1000]} hide />
              <ReferenceLine y={0} stroke="#000000" strokeWidth={8} yAxisId="calories" />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="absolute inset-0">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 20, right: 0, left: 0, bottom: 50 }}>
              <XAxis 
                dataKey="day" 
                axisLine={false}
                tickLine={false}
                tick={(props) => {
                  const { x, y, payload } = props;
                  return (
                    <g transform={`translate(${x},${y})`}>
                      <circle cx="0" cy="20" r="12" fill="#e5e7eb" />
                      <text x="0" y="24" textAnchor="middle" fill="#666" fontSize="12">
                        {payload.value[0]}
                      </text>
                    </g>
                  );
                }}
              />
              <Bar
                dataKey={(data) => (data.calories > 1000 ? data.calories-1000 : 0)}
                fill="#9CA3AF"
                barSize={30}
                radius={(props) => {
                  const diff = props.payload.calories - 1000;
                  if (diff === 0) return [0, 0, 0, 0];
                  return diff > 0 ? [15, 15, 0, 0] : [0, 0, 15, 15];
                }}
                yAxisId="calories"
              />
              <YAxis yAxisId="calories" domain={[-1000, 1000]} hide />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="absolute inset-0">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 20, right: 0, left: 0, bottom: 50 }}>
              <XAxis 
                dataKey="day" 
                axisLine={false}
                tickLine={false}
                tick={(props) => {
                  const { x, y, payload } = props;
                  return (
                    <g transform={`translate(${x},${y})`}>
                      <circle cx="0" cy="20" r="12" fill="#e5e7eb" />
                      <text x="0" y="24" textAnchor="middle" fill="#666" fontSize="12">
                        {payload.value[0]}
                      </text>
                    </g>
                  );
                }}
              />
              <Bar 
                dataKey="calories"
                fill="#3B82F6"
                barSize={16}
                radius={[8, 8, 0, 0]}
                yAxisId="calories"
              />
              <YAxis yAxisId="calories" domain={[0, 2000]} hide orientation="right" />
              <Tooltip />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
      <div className="flex justify-between items-center mt-6">
        <button 
          onClick={() => navigateWeek('prev')}
          className="w-10 h-10 flex items-center justify-center rounded-lg bg-white hover:bg-gray-50 border border-gray-200 shadow-sm transition-colors text-gray-700 hover:text-gray-900"
          aria-label="Previous week"
        >
          <ChevronLeft className="h-4 w-4 text-gray-600" />
        </button>
        <div className="text-base font-medium text-gray-900">
          {formatDateRange()}
        </div>
        <button 
          onClick={() => navigateWeek('next')}
          className="w-10 h-10 flex items-center justify-center rounded-lg bg-white hover:bg-gray-50 border border-gray-200 shadow-sm transition-colors text-gray-700 hover:text-gray-900"
          aria-label="Next week"
        >
          <ChevronRight className="h-4 w-4 text-gray-600" />
        </button>
      </div>
    </div>
  );
}
