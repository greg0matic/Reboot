
import React from 'react';
import { cn } from '@/lib/utils';

interface NutritionTooltipProps {
  isVisible: boolean;
  className?: string;
  day?: string;
  date?: string;
  calories?: number;
  deficit?: number;
  protein?: number;
  proteinPercent?: number;
  carbs?: number;
  carbsPercent?: number;
  fat?: number;
  fatPercent?: number;
  weight?: number | null;
  weightUnit?: string;
}

export function NutritionTooltip({
  isVisible = true,
  className,
  day,
  date,
  calories,
  deficit,
  protein,
  proteinPercent,
  carbs,
  carbsPercent,
  fat,
  fatPercent,
  weight,
  weightUnit = 'kg'
}: NutritionTooltipProps) {
  if (!isVisible) return null;
  
  return (
    <div className={cn(
      "bg-white p-3 rounded-lg shadow-md border border-gray-200",
      className
    )}>
      {(day || date) && (
        <p className="font-semibold text-gray-900 mb-1">
          {day && day} {date && `- ${date}`}
        </p>
      )}
      {calories !== undefined && (
        <p className="text-sm text-gray-700">
          <span className="font-medium">Calories:</span> {calories}
        </p>
      )}
      {deficit !== undefined && deficit > 0 && (
        <p className="text-sm text-green-700">
          <span className="font-medium">Deficit:</span> {Math.round(deficit)}
        </p>
      )}
      {weight !== undefined && weight !== null && (
        <p className="text-sm text-gray-700">
          <span className="font-medium">Weight:</span> {weight}{weightUnit}
        </p>
      )}
      {(protein !== undefined && proteinPercent !== undefined) && (
        <p className="text-sm text-gray-700 flex items-center">
          <span className="w-2 h-2 rounded-full mr-2" style={{ backgroundColor: "#9575D9" }}></span>
          <span className="font-medium">Protein: </span> {Math.round(protein)}g ({Math.round(proteinPercent)}%)
        </p>
      )}
      {(carbs !== undefined && carbsPercent !== undefined) && (
        <p className="text-sm text-gray-700 flex items-center">
          <span className="w-2 h-2 rounded-full mr-2" style={{ backgroundColor: "#A4A4A4" }}></span>
          <span className="font-medium">Carbs: </span> {Math.round(carbs)}g ({Math.round(carbsPercent)}%)
        </p>
      )}
      {(fat !== undefined && fatPercent !== undefined) && (
        <p className="text-sm text-gray-700 flex items-center">
          <span className="w-2 h-2 rounded-full mr-2" style={{ backgroundColor: "#F3AE99" }}></span>
          <span className="font-medium">Fat: </span> {Math.round(fat)}g ({Math.round(fatPercent)}%)
        </p>
      )}
    </div>
  );

  return (
    <div 
      className={cn(
        "bg-white p-3 rounded-lg shadow-md border border-gray-200 mt-2 mx-auto w-[90%] max-w-[400px]",
        className
      )}
    >
      {(day || date) && (
        <p className="font-semibold text-gray-900 mb-1">
          {day && day} {date && `- ${date}`}
        </p>
      )}
      <div className="grid grid-cols-2 gap-2">
        <div>
          {calories !== undefined && (
            <p className="text-sm text-gray-700">
              <span className="font-medium">Calories:</span> {Math.round(calories)}
            </p>
          )}
          {deficit !== undefined && deficit > 0 && (
            <p className="text-sm text-green-700">
              <span className="font-medium">Deficit:</span> {Math.round(deficit)}
            </p>
          )}
          {weight !== undefined && weight !== null && (
            <p className="text-sm text-gray-700">
              <span className="font-medium">Weight:</span> {weight}{weightUnit}
            </p>
          )}
        </div>
        <div>
          {(protein !== undefined && proteinPercent !== undefined) && (
            <p className="text-sm text-gray-700 flex items-center">
              <span className="w-2 h-2 rounded-full mr-2" style={{ backgroundColor: "#9575D9" }}></span>
              <span className="font-medium">Protein: </span> {Math.round(protein)}g ({Math.round(proteinPercent)}%)
            </p>
          )}
          {(carbs !== undefined && carbsPercent !== undefined) && (
            <p className="text-sm text-gray-700 flex items-center">
              <span className="w-2 h-2 rounded-full mr-2" style={{ backgroundColor: "#A4A4A4" }}></span>
              <span className="font-medium">Carbs: </span> {Math.round(carbs)}g ({Math.round(carbsPercent)}%)
            </p>
          )}
          {(fat !== undefined && fatPercent !== undefined) && (
            <p className="text-sm text-gray-700 flex items-center">
              <span className="w-2 h-2 rounded-full mr-2" style={{ backgroundColor: "#F3AE99" }}></span>
              <span className="font-medium">Fat: </span> {Math.round(fat)}g ({Math.round(fatPercent)}%)
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
