
import React from 'react';

interface MealSuggestionProps {
  title: string;
}

export function MealSuggestion({ title }: MealSuggestionProps) {
  return (
    <div className="mx-3 mt-1 h-[48px] bg-black rounded-lg flex items-center px-3">
      <span className="text-white text-sm">{title}</span>
    </div>
  );
}
