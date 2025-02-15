
import { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer } from 'recharts';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface CalorieData {
  day: string;
  calories: number;
  target: number;
}

const getStartOfWeek = (date: Date): Date => {
  const day = date.getDay();
  const diff = (day + 1) % 7;
  return new Date(date.setDate(date.getDate() - diff));
};

const fetchWeekData = async (startDate: Date): Promise<CalorieData[]> => {
  const endDate = new Date(startDate);
  endDate.setDate(endDate.getDate() + 6);
  endDate.setHours(23, 59, 59, 999); // Set to end of day

  try {
    startDate.setHours(0, 0, 0, 0); // Set to start of day
    const response = await fetch(`/api/meals?start=${startDate.toISOString()}&end=${endDate.toISOString()}`);
    if (!response.ok) {
      console.error('Server response:', await response.text());
      throw new Error('Failed to fetch meal data');
    }
    const meals = await response.json();
    if (!Array.isArray(meals)) {
      throw new Error('Invalid meal data format');
    }

    const days = ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
    return days.map((day, index) => {
      const date = new Date(startDate);
      date.setDate(date.getDate() + index);
      const dateStr = date.toISOString().split('T')[0];

      const dayMeals = meals.filter((meal: any) => meal.date?.startsWith(dateStr));
      const totalCalories = dayMeals.reduce((sum: number, meal: any) => {
        try {
          const components = JSON.parse(meal.components);
          return sum + (components?.user_response?.component_metrics?.nutritional_metrics?.calories || 0);
        } catch (e) {
          console.error('Error parsing meal components:', e);
          return sum;
        }
      }, 0);

      return {
        day,
        calories: Math.round(totalCalories),
        target: 2000 // You might want to make this configurable per user
      };
    });
  } catch (error) {
    console.error('Error fetching meal data:', error);
    throw error;
  }
};

export function CalorieHistory() {
  const [currentWeekStart, setCurrentWeekStart] = useState(getStartOfWeek(new Date()));
  const [data, setData] = useState<CalorieData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        setIsLoading(true);
        const weekData = await fetchWeekData(currentWeekStart);
        setData(weekData);
        setError(null);
      } catch (err) {
        setError('Failed to load calorie data. Please try again.');
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, [currentWeekStart]);

  const navigateWeek = (direction: 'prev' | 'next') => {
    const newDate = new Date(currentWeekStart);
    newDate.setDate(newDate.getDate() + (direction === 'next' ? 7 : -7));
    setCurrentWeekStart(newDate);
  };

  if (isLoading) {
    return <div className="flex items-center justify-center h-64">Loading...</div>;
  }

  if (error) {
    return <div className="flex items-center justify-center h-64 text-red-500">{error}</div>;
  }

  return (
    <div className="bg-white rounded-lg p-4 shadow-sm">
      <div className="h-64 mb-4">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data}>
            <XAxis dataKey="day" />
            <YAxis />
            <Bar dataKey="calories" fill="#2563EB" />
            <Bar dataKey="target" fill="#E5E7EB" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="flex justify-between items-center">
        <button 
          onClick={() => navigateWeek('prev')}
          className="p-2 rounded-lg hover:bg-gray-100"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <span className="font-medium">
          {currentWeekStart.toLocaleDateString()} - {
            new Date(currentWeekStart.getTime() + 6 * 24 * 60 * 60 * 1000).toLocaleDateString()
          }
        </span>
        <button 
          onClick={() => navigateWeek('next')}
          className="p-2 rounded-lg hover:bg-gray-100"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}
