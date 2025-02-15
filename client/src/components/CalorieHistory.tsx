import { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer } from 'recharts';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface CalorieData {
  day: string;
  calories: number;
  target: number;
}

interface CalorieHistoryProps {
  startDate: Date;
  onWeekChange: (direction: 'prev' | 'next') => void;
}

const DEFAULT_TARGET = 2000;

export function CalorieHistory({ startDate, onWeekChange }: CalorieHistoryProps) {
  const [data, setData] = useState<CalorieData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        setIsLoading(true);
        const endDate = new Date(startDate);
        endDate.setDate(endDate.getDate() + 6);

        const response = await fetch(`/api/meals?start=${startDate.toISOString()}&end=${endDate.toISOString()}`);
        if (!response.ok) {
          throw new Error('Failed to fetch meal data');
        }

        const meals = await response.json();
        const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
        const weekData = days.map((day, index) => {
          const date = new Date(startDate);
          date.setDate(date.getDate() + index);
          const dateStr = date.toISOString().split('T')[0];

          const dayMeals = meals.filter((meal: any) => {
            const mealDate = new Date(meal.date);
            return mealDate.toISOString().split('T')[0] === dateStr;
          });

          const totalCalories = dayMeals.reduce((sum: number, meal: any) => {
            if (meal.components) {
              try {
                const components = JSON.parse(meal.components);
                // Assuming a consistent structure within components
                return sum + components.user_response.component_metrics.nutritional_metrics.calories;
              } catch (parseError) {
                console.error("Error parsing meal components:", parseError, meal);
                return sum; // Skip if parsing fails
              }
            }
            return sum;
          }, 0);

          return {
            day,
            calories: Math.round(totalCalories),
            target: DEFAULT_TARGET
          };
        });

        setData(weekData);
        setError(null);
      } catch (err) {
        setError('Failed to load calorie data');
        console.error('Error loading data:', err);
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, [startDate]);

  if (isLoading) {
    return <div className="flex items-center justify-center h-64 text-gray-500">Loading...</div>;
  }

  if (error) {
    return <div className="flex items-center justify-center h-64 text-red-500">{error}</div>;
  }

  return (
    <div className="bg-white rounded-lg p-4 shadow-sm mt-4 flex-grow">
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data}>
            <XAxis dataKey="day" />
            <YAxis />
            <Bar dataKey="calories" fill="#2563EB" />
            <Bar dataKey="target" fill="#E5E7EB" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}