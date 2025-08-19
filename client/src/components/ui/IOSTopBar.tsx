import React from 'react';
import { ChevronLeft } from 'lucide-react';

interface IOSTopBarProps {
  onBack: () => void;
  title?: string;
  floating?: boolean;
}

export function IOSTopBar({ onBack, title, floating = false }: IOSTopBarProps) {
  const baseClasses = "flex items-center w-full px-4 py-3 bg-white/95 backdrop-blur-sm border-b border-gray-200/50";
  const floatingClasses = floating 
    ? "absolute top-0 left-0 right-0 z-50 shadow-sm" 
    : "";

  return (
    <div className={`${baseClasses} ${floatingClasses}`}>
      <button
        onClick={onBack}
        className="flex items-center justify-center w-8 h-8 rounded-full hover:bg-gray-100 transition-colors active:bg-gray-200"
        aria-label="Go back"
      >
        <ChevronLeft className="w-6 h-6 text-blue-500" />
      </button>
      
      {title && (
        <div className="flex-1 text-center">
          <h1 className="text-lg font-semibold text-gray-900 truncate">
            {title}
          </h1>
        </div>
      )}
      
      {/* Spacer to center the title when present */}
      {title && <div className="w-8 h-8" />}
    </div>
  );
}