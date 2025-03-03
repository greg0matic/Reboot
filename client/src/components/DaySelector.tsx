
import React from 'react';
import { format } from 'date-fns';

interface DaySelectorProps {
  startDate: Date;
  data: any[];
  selectedDay: any;
  onSelectDay: (day: any) => void;
}

export function DaySelector({ startDate, data, selectedDay, onSelectDay }: DaySelectorProps) {
  return (
    <div className="flex flex-wrap gap-2 mt-4 mb-2 justify-center">
      {data.map((day, index) => {
        const date = new Date(startDate);
        date.setDate(date.getDate() + index);
        const formattedDate = format(date, 'MMM dd');
        
        const isSelected = selectedDay && selectedDay.day === day.day;
        
        return (
          <button
            key={index}
            onClick={() => onSelectDay(day)}
            className={`px-3 py-1.5 rounded-lg text-sm transition-colors duration-200 ${
              isSelected 
                ? 'bg-black text-white' 
                : 'bg-gray-100 text-gray-800 hover:bg-gray-200'
            }`}
          >
            {day.day} ({formattedDate})
          </button>
        );
      })}
    </div>
  );
}
