
import React from 'react';

interface DaySelectorProps {
  startDate: Date;
  data: any[];
  selectedDay: string;
  onSelectDay: (day: string) => void;
}

export function DaySelector({ startDate, data, selectedDay, onSelectDay }: DaySelectorProps) {
  return (
    <div className="flex justify-between bg-white rounded-lg p-2 shadow-sm">
      {data.map((day, index) => (
        <button
          key={day.day}
          className={`px-2 py-1 rounded-md text-sm font-medium transition-colors ${
            day.day === selectedDay
              ? 'bg-blue-500 text-white'
              : 'text-gray-700 hover:bg-gray-100'
          }`}
          onClick={() => onSelectDay(day.day)}
        >
          {day.day}
        </button>
      ))}
    </div>
  );
}
