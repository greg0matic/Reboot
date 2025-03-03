
import React from 'react';
import { format } from 'date-fns';

interface DayDetailsProps {
  selectedDay: any;
  startDate: Date;
  dayIndex: number;
  weeklyMetrics: any;
}

export function DayDetails({ selectedDay, startDate, dayIndex, weeklyMetrics }: DayDetailsProps) {
  if (!selectedDay) return null;

  const date = new Date(startDate);
  date.setDate(date.getDate() + dayIndex);
  const formattedDate = format(date, 'EEEE, MMMM d, yyyy');

  return (
    <div className="mt-4 p-4 rounded-lg border border-gray-200 shadow-sm bg-white">
      <h3 className="font-semibold text-gray-900 mb-3">{formattedDate}</h3>
      
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <div className="flex justify-between">
            <span className="text-gray-600">Calories:</span>
            <span className="font-medium">{selectedDay.calories}</span>
          </div>
          
          {weeklyMetrics.baseCalories - selectedDay.calories > 0 && (
            <div className="flex justify-between">
              <span className="text-gray-600">Deficit:</span>
              <span className="font-medium text-green-600">
                {Math.round(weeklyMetrics.baseCalories - selectedDay.calories)} cal
              </span>
            </div>
          )}
        </div>
        
        <div className="space-y-2">
          <div className="flex justify-between">
            <span className="text-gray-600">Protein:</span>
            <span className="font-medium">{Math.round(selectedDay.protein)}g</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">Carbs:</span>
            <span className="font-medium">{Math.round(selectedDay.carbs)}g</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">Fat:</span>
            <span className="font-medium">{Math.round(selectedDay.fat)}g</span>
          </div>
        </div>
      </div>
    </div>
  );
}
