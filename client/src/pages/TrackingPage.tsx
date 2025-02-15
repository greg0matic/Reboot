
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
      <div className="flex flex-col gap-4">
        <h1 className="text-2xl font-bold text-black">Calorie Tracking</h1>
        <div className="flex items-center justify-between bg-white rounded-lg p-4 shadow-sm">
          <button 
            onClick={() => navigateWeek('prev')}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <ChevronLeft className="h-6 w-6 text-gray-600" />
          </button>
          <span className="font-medium text-gray-700">
            {currentWeekStart.toLocaleDateString('en-US', { 
              month: 'short', 
              day: 'numeric' 
            })} - {
              new Date(currentWeekStart.getTime() + 6 * 24 * 60 * 60 * 1000)
                .toLocaleDateString('en-US', { 
                  month: 'short', 
                  day: 'numeric' 
                })
            }
          </span>
          <button 
            onClick={() => navigateWeek('next')}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <ChevronRight className="h-6 w-6 text-gray-600" />
          </button>
        </div>
      </div>
      <CalorieHistory 
        startDate={currentWeekStart} 
        onWeekChange={navigateWeek}
      />
    </div>
  );
}
