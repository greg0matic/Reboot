
import { CalorieHistory } from '@/components/CalorieHistory';

import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const getStartOfWeek = (date: Date): Date => {
  const day = date.getDay();
  const diff = (day + 1) % 7;
  return new Date(date.setDate(date.getDate() - diff));
};

export default function TrackingPage() {
  const [currentWeekStart, setCurrentWeekStart] = useState(getStartOfWeek(new Date()));

  const navigateWeek = (direction: 'prev' | 'next') => {
    const newDate = new Date(currentWeekStart);
    newDate.setDate(newDate.getDate() + (direction === 'next' ? 7 : -7));
    setCurrentWeekStart(newDate);
  };

  return (
    <div className="flex flex-col h-full bg-[#F5F5F5] p-4">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-bold">Calorie Tracking</h1>
        <div className="flex items-center gap-4">
          <button 
            onClick={() => navigateWeek('prev')}
            className="p-2 rounded-lg hover:bg-gray-200"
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
            className="p-2 rounded-lg hover:bg-gray-200"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>
      <CalorieHistory startDate={currentWeekStart} />
    </div>
  );
}
