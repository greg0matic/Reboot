import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { CalorieChart } from '@/components/CalorieChart';
import backButton from '@/assets/noun-back-button-2916775.png'; // Assumed import path. Adjust as needed.

export default function TrackingPage({authFetch}) {
  const [currentWeekStart, setCurrentWeekStart] = useState(() => {
    const date = new Date();
    date.setDate(date.getDate() - 6);
    return date;
  });

  const navigateWeek = (direction: 'prev' | 'next') => {
    const newDate = new Date(currentWeekStart);
    newDate.setDate(newDate.getDate() + (direction === 'next' ? 7 : -7));
    setCurrentWeekStart(newDate);
  };

  const navigate = (path: string) => {
    // Implement your navigation logic here.  This example uses window.location, but you might use a router instead.
    window.location.href = path;
  };


  return (
    <div className="flex flex-col min-h-screen bg-[#F5F5F5] [background-image:radial-gradient(#E0E0E0_1.5px,transparent_1.5px)] [background-size:16px_16px] p-4 gap-4">
      <div className="flex flex-col gap-4 shrink-0">
        <div className="flex items-center gap-4 mb-2">
          <div className="h-12 w-12 flex items-center justify-center flex-shrink-0">
            <img
              src={backButton}
              alt="Back Button"
              className="h-10 w-10 object-contain cursor-pointer"
              onClick={() => navigate('/')}
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 bg-white rounded-lg p-4 shadow-sm">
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
    <CalorieChart startDate={currentWeekStart} authFetch={authFetch}/>
    </div>
  );
}