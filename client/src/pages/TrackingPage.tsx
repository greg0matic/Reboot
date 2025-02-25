
import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { CalorieChart } from '@/components/CalorieChart';
import backButton from '@/assets/noun-back-button-2916775.png';

export default function TrackingPage({authFetch}) {
  const [currentWeekStart, setCurrentWeekStart] = useState(() => {
    const date = new Date();
    date.setDate(date.getDate() - 6);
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

  return (
    <div style={containerStyle}>
    <div className="flex flex-col min-h-screen bg-[#F5F5F5] [background-image:radial-gradient(#E0E0E0_1.5px,transparent_1.5px)] [background-size:16px_16px] p-4 gap-0">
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
            <button 
              onClick={() => navigateWeek('next')}
              className="p-2 hover:bg-gray-100 rounded-full transition-colors"
            >
              <ChevronRight className="h-6 w-6 text-gray-600" />
            </button>
          </div>
        </div>
      </div>
      <CalorieChart startDate={currentWeekStart} authFetch={authFetch}/>
    </div>
  </div>
    );
}
