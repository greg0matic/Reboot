
import { useState } from 'react';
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
