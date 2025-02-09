
import React from 'react';

interface MealSuggestionProps {
  title: string;
  calories?: number;
}

export function MealSuggestion({ title, calories = 325 }: MealSuggestionProps) {
  return (
    <div className="mx-3 mt-1 h-[48px] bg-black rounded-lg flex items-center px-3">
      <div className="flex items-baseline mr-2 text-white">
        <span className="text-[36px] leading-none font-bold">{calories}</span>
        <span className="text-[14px] leading-none ml-1">cal</span>
      </div>
      <span className="text-white text-sm">{title}</span>
    </div>
  );
}
