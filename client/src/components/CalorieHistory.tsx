import { useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, ReferenceLine, ResponsiveContainer } from 'recharts';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';

interface CalorieData {
  day: string;
  date: string;
  calories: number;
  target: number;
}

const getStartOfWeek = (date: Date): Date => {
  const day = date.getDay();
  const diff = (day + 1) % 7;
  return new Date(date.setDate(date.getDate() - diff));
};

import axios from 'axios';

const fetchWeekData = async (startDate: Date): Promise<CalorieData[]> => {
  const endDate = new Date(startDate);
  endDate.setDate(endDate.getDate() + 6);

  try {
    const response = await axios.get(`/api/meals?start=${startDate.toISOString()}&end=${endDate.toISOString()}`);
    const meals = response.data;

  const days = ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
  return days.map((day, index) => {
    const date = new Date(startDate);
    date.setDate(date.getDate() + index);
    const dateStr = date.toISOString().split('T')[0];

    const dayMeals = meals.filter((meal: any) => 
      meal.date.startsWith(dateStr)
    );

    const totalCalories = dayMeals.reduce((sum: number, meal: any) => {
      try {
        const components = JSON.parse(meal.components);
        const calories = components.user_response?.component_metrics?.nutritional_metrics?.calories || 0;
        return sum + calories;
      } catch (e) {
        console.error('Error parsing meal components:', e);
        return sum;
      }
    }, 0);

    return {
      day,
      date: dateStr,
      calories: totalCalories || 0,
      target: 1000
    };
  });
  } catch (error) {
    console.error('Error fetching meal data:', error);
    throw error;
  }
};

export function CalorieHistory() {
  const [currentWeekStart, setCurrentWeekStart] = useState(getStartOfWeek(new Date()));

  const { data = [], isLoading, error } = useQuery({
    queryKey: ['calories', currentWeekStart.toISOString()],
    queryFn: () => fetchWeekData(currentWeekStart),
    retry: 1
  });

  if (error) {
    return (
      <div className="w-full h-[450px] bg-white rounded-lg p-4 flex items-center justify-center">
        <p className="text-gray-600">Unable to load calorie data. Please try again.</p>
      </div>
    );
  }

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

  // Calculate weekly statistics
  const calculateWeeklyStats = () => {
    const targetDeficit = 7000; // Weekly target (7 days * 1000 calories)
    const actualDeficit = data.reduce((sum, day) => sum + (2000 - day.calories), 0);
    const deficitPercentage = Math.round((actualDeficit / targetDeficit) * 100);
    const deficitDays = data.filter(day => day.calories < 2000).length;
    const fatLossEquivalent = (actualDeficit / 3500).toFixed(1); // 3500 calories = 1 lb of fat

    return {
      deficitPercentage: Math.max(0, Math.min(100, deficitPercentage)),
      deficitDays,
      fatLossEquivalent
    };
  };

  const weeklyStats = calculateWeeklyStats();

  return (
    <div className="w-full bg-white rounded-lg p-4">
      <div className="flex justify-between mb-6 gap-4">
        <div className="flex-1 bg-blue-600 rounded-lg p-3 text-center text-white">
          <div className="text-[40px] leading-tight font-bold">{weeklyStats.deficitPercentage}<span className="text-2xl">%</span></div>
          <div className="text-sm">of weekly<br/>deficit target</div>
        </div>
        <div className="flex-1 bg-black rounded-lg p-3 text-center text-white">
          <div className="text-[40px] leading-tight font-bold">{weeklyStats.fatLossEquivalent}<span className="text-2xl ml-1">lbs</span></div>
          <div className="text-sm">of fat<br/>equivalent</div>
        </div>
      </div>
      <div className="h-[320px]">
      <div className="relative w-full h-[calc(100%-40px)]">
        <div className="absolute inset-0 z-0">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 0, right: 0, left: 0, bottom: 30 }} barGap={0} barCategoryGap={0}>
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
                fill="none"
                stroke="#e5e7eb"
                strokeWidth={1}
                barSize={30}
                radius={[0, 0, 0, 0]}
                yAxisId="calories"
              />
              <YAxis yAxisId="calories" domain={[0, 2500]} scale="linear" orientation="left" hide />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="absolute inset-0 z-10">
          <div className="absolute top-[15%] left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-gray-300 text-black px-2 leading-[0.7rem] rounded-full text-[8px] font-medium z-20 whitespace-pre-line">
            Maintenance{'\n'}Calories (2000)
          </div>
          <div className="absolute top-[47.5%] left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-black text-white px-2 leading-[0.7rem] rounded-full text-[8px] font-medium z-20 whitespace-pre-line">
            Target{'\n'}Calories (1000)
          </div>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 0, right: 0, left: 0, bottom: 30 }} barGap={0} barCategoryGap={0}>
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
                dataKey={(data) => (data.calories > 2000 ? data.calories-2000 : 0)}
                fill="#FFA500"
                barSize={30}
                radius={[0, 0, 0, 0]}
                yAxisId="calories"
              />
              <YAxis yAxisId="calories" domain={[-2000, 500]} scale="linear" orientation="left" hide />
              <ReferenceLine 
                y={-8} 
                stroke="#D1D5DB" 
                strokeWidth={8} 
                yAxisId="calories"
                label={{
                  value: "Maintenance Calories",
                  position: "right",
                  fill: "#D1D5DB",
                  fontSize: 12,
                  fontWeight: "bold"
                }}
              />
              <ReferenceLine 
                y={-1008} 
                stroke="#000000" 
                strokeWidth={8} 
                yAxisId="calories"
                label={{
                  value: "Target Calories",
                  position: "right",
                  fill: "#000000",
                  fontSize: 12,
                  fontWeight: "bold"
                }}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="absolute inset-0 z-0">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 0, right: 0, left: 0, bottom: 30 }} barGap={0} barCategoryGap={0}>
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
                dataKey={(data) => (data.calories < 2000 ? data.calories-2000 : 0)}
                fill="#2563EB"
                barSize={30}
                radius={[0, 0, 0, 0]}
                yAxisId="calories"
              />
              <YAxis yAxisId="calories" domain={[-2000, 500]} scale="linear" orientation="left" hide />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
      <div className="flex justify-between items-center mb-4">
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
          className="w-10 h-10 flex items-center justify-center rounded-lg bg-blue-100 hover:bg-blue-200 border border-blue-400 shadow-sm transition-colors text-black"
          aria-label="Next week"
        >
          <ChevronRight className="h-4 w-4 text-black" />
        </button>
      </div>
      <div className="max-w-[200px] mx-auto bg-blue-100 rounded-lg p-3 text-center">
        <div className="text-2xl font-bold">{weeklyStats.deficitDays}</div>
        <div className="text-sm text-gray-600">calorie deficit days this week</div>
      </div>
    </div>
    </div>
  );
}