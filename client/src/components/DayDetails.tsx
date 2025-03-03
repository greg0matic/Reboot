
import React from 'react';

interface DayDetailsProps {
  day: any;
  weightUnit: string;
  baseCalories: number;
}

export function DayDetails({ day, weightUnit, baseCalories }: DayDetailsProps) {
  return (
    <div className="bg-white rounded-lg p-4 shadow-sm">
      <h3 className="text-lg font-medium text-gray-900">{day.formattedDate} ({day.day})</h3>
      
      <div className="mt-2 grid grid-cols-2 gap-4">
        <div>
          <div className="flex justify-between">
            <span className="text-sm text-gray-600">Calories:</span>
            <span className="text-sm font-medium">{day.calories} cal</span>
          </div>
          
          {day.weight && (
            <div className="flex justify-between">
              <span className="text-sm text-gray-600">Weight:</span>
              <span className="text-sm font-medium">{day.weight} {weightUnit}</span>
            </div>
          )}
          
          <div className="flex justify-between">
            <span className="text-sm text-gray-600">Daily Target:</span>
            <span className="text-sm font-medium">{baseCalories} cal</span>
          </div>
        </div>
        
        <div>
          <div className="flex justify-between">
            <span className="text-sm text-gray-600">Carbs:</span>
            <span className="text-sm font-medium">{day.carbs}g ({Math.round(day.carbsPercent)}%)</span>
          </div>
          
          <div className="flex justify-between">
            <span className="text-sm text-gray-600">Protein:</span>
            <span className="text-sm font-medium">{day.protein}g ({Math.round(day.proteinPercent)}%)</span>
          </div>
          
          <div className="flex justify-between">
            <span className="text-sm text-gray-600">Fat:</span>
            <span className="text-sm font-medium">{day.fat}g ({Math.round(day.fatPercent)}%)</span>
          </div>
        </div>
      </div>
      
      <div className="mt-3 border-t pt-2">
        {day.calories > 0 && (
          <div>
            {baseCalories - day.calories > 0 ? (
              <p className="text-sm text-green-600">
                You were under your daily target by {Math.abs(baseCalories - day.calories)} calories
              </p>
            ) : (
              <p className="text-sm text-red-600">
                You exceeded your daily target by {Math.abs(baseCalories - day.calories)} calories
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
