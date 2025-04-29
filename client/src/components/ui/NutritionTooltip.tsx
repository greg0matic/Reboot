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
      <p className="text-sm text-gray-700">
        <span className="font-medium">Calories:</span> {calories ? Math.round(calories) : '0'}
      </p>
      {deficit !== undefined && deficit > 0 && (
        <p className="text-sm text-green-700">
          <span className="font-medium">Deficit:</span> {Math.round(deficit)}
        </p>
      )}
      {deficit < 0 && (
        <p className="text-sm text-red-600">
          <span className="font-medium">Surplus:</span> {Math.round(deficit)}
        </p>
      )}
      <p className="text-sm text-gray-700">
        <span className="font-medium">Weight:</span> {weight ? weight : '0'}{weightUnit}
      </p>
      <p className="text-sm text-gray-700 flex items-center">
        <span className="w-2 h-2 rounded-full mr-2" style={{ backgroundColor: "#9575D9" }}></span>
        <span className="font-medium">Protein: </span>&nbsp;{protein ? Math.round(protein) : '0'}g ({proteinPercent ? Math.round(proteinPercent) : '0'}%)
      </p>
      <p className="text-sm text-gray-700 flex items-center">
        <span className="w-2 h-2 rounded-full mr-2" style={{ backgroundColor: "#A4A4A4" }}></span>
        <span className="font-medium">Carbs: </span>&nbsp;{carbs ? Math.round(carbs) : '0'}g ({carbsPercent ? Math.round(carbsPercent) : '0'}%)
      </p>
      <p className="text-sm text-gray-700 flex items-center">
        <span className="w-2 h-2 rounded-full mr-2" style={{ backgroundColor: "#F3AE99" }}></span>
        <span className="font-medium">Fat: </span>&nbsp;{fat ? Math.round(fat) : '0'}g ({fatPercent ? Math.round(fatPercent) : '0'}%)
      </p>
    </div>
  );
}