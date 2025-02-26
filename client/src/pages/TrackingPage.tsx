
import { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { CalorieChart } from '@/components/CalorieChart';
import { ScalingArrow } from '@/components/ScalingArrow';
import backButton from '@/assets/noun-back-button-2916775.png';
import { NutritionWeekResponse } from '../../../shared/schema';

export default function TrackingPage({authFetch}) {
  const [nutritionWeek, setNutritionWeek] = useState<NutritionWeekResponse>();
  const [currentWeekStart, setCurrentWeekStart] = useState(() => {
    const date = new Date();
    date.setDate(date.getDate() - 7);  //track 7 days up to and including yeserday
    return date;
  });

  const containerStyle = {
    backgroundColor: 'white',
    minHeight: '100vh'
  };

  const navigateWeek = (direction: 'prev' | 'next') => {
    const newDate = new Date(currentWeekStart);
    newDate.setDate(newDate.getDate() + (direction === 'next' ? 7 : -7));
    setCurrentWeekStart(newDate);
  };

  const navigate = (path: string) => {
    window.location.href = path;
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        const data = await authFetch(`/api/nutrition/week?startTime=${currentWeekStart.toISOString()}&endTime=${new Date(currentWeekStart.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString()}`);
        const response = await data.json() as NutritionWeekResponse;
        setNutritionWeek(response);
      } catch (error) {
        console.error('Error fetching nutrition data:', error);
      }
    };
    fetchData();
  }, [currentWeekStart]);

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
      <CalorieChart startDate={currentWeekStart} authFetch={authFetch} nutritionWeek={nutritionWeek}/>
    </div>
  </div>
    );
}
