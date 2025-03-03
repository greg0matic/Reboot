import React, { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { CalorieChart } from '@/components/CalorieChart';
import { NutritionTooltip } from '@/components/ui/NutritionTooltip';
import backButton from '@/assets/noun-back-button-2916775.png';

export default function TrackingPage({authFetch}) {
  const [currentWeekStart, setCurrentWeekStart] = useState(() => {
    const date = new Date();
    date.setDate(date.getDate() - 7);  // Default: track 7 days up to and including yesterday
    console.log('Initial date range:', date.toISOString());
    return date;
  });

  const containerStyle = {
    backgroundColor: 'white',
    minHeight: '100vh'
  };

  const navigateWeek = (direction: 'prev' | 'next') => {
    const newDate = new Date(currentWeekStart);
    newDate.setDate(newDate.getDate() + (direction === 'next' ? 7 : -7));
    console.log(`Navigating to ${direction} week:`, newDate.toISOString());
    setCurrentWeekStart(newDate);
  };

  const navigate = (path: string) => {
    window.location.href = path;
  };

  return (
    <div style={containerStyle}>
    <div className="flex flex-col min-h-screen p-4 gap-0">
      <div className="flex flex-col gap-4 shrink-0">
        <div className="flex items-center rounded-lg mr-4">
          <div className="h-10 w-10 flex items-center justify-center">
            <img
              src={backButton}
              alt="Back Button"
              className="h-8 w-8 object-contain cursor-pointer"
              onClick={() => navigate('/')}
            />
          </div>
          <div className="flex-1 flex items-center justify-center gap-3 p-2">
            <button 
              onClick={() => navigateWeek('prev')}
              className="p-2 hover:bg-gray-100 rounded-full transition-colors"
            >
              <ChevronLeft className="h-6 w-6 text-gray-600" />
            </button>
            <div className="flex items-center gap-2">
              <span className="font-medium text-gray-700 text-[20px]">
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
            </div>
            <button 
              onClick={() => navigateWeek('next')}
              className="p-2 hover:bg-gray-100 rounded-full transition-colors"
            >
              <ChevronRight className="h-6 w-6 text-gray-600" />
            </button>
          </div>
        </div>
      </div>
      {/* Track selected day at the page level */}
      <TrackingPageCalorieChart startDate={currentWeekStart} authFetch={authFetch}/>
    </div>
  </div>
  );
}

// Component to manage selectedDay state
function TrackingPageCalorieChart({ startDate, authFetch }: { startDate: Date, authFetch: any }) {
  // Get yesterday's date string in the format 'YYYY-MM-DD'
  const getYesterdayDateString = () => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    return yesterday.toISOString().split('T')[0];
  };

  const [selectedDay, setSelectedDay] = React.useState<string>(getYesterdayDateString());
  const [selectedDayData, setSelectedDayData] = React.useState<any>(null);
  const [weekData, setWeekData] = React.useState<any>(null);
  
  // Handle getting the data for the selected day
  const handleDaySelect = (day: string, dayData?: any) => {
    setSelectedDay(day);
    if (dayData) {
      setSelectedDayData(dayData);
    }
  };

  return (
    <div className="flex flex-col">
      <CalorieChart 
        startDate={startDate} 
        authFetch={authFetch} 
        selectedDay={selectedDay}
        onDaySelect={handleDaySelect}
      />
      
      <div className="mt-4 px-4">
        {selectedDayData && (
          <NutritionTooltip
            isVisible={!!selectedDay}
            day={selectedDayData.day}
            date={selectedDayData.date}
            calories={selectedDayData.calories}
            deficit={selectedDayData.deficit}
            protein={selectedDayData.protein}
            proteinPercent={selectedDayData.proteinPercent}
            carbs={selectedDayData.carbs}
            carbsPercent={selectedDayData.carbsPercent}
            fat={selectedDayData.fat}
            fatPercent={selectedDayData.fatPercent}
            weight={selectedDayData.weight}
          />
        )}
      </div>
    </div>
  );
}