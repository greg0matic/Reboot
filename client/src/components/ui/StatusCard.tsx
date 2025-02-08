
import React from 'react';

interface StatusCardProps {
  title: string;
  isOpen: boolean;
  onToggle: () => void;
  children?: React.ReactNode;
}

export function StatusCard({ title, isOpen, onToggle, children }: StatusCardProps) {
  return (
    <div 
      onClick={onToggle}
      className={`w-full rounded-xl transition-all duration-300 cursor-pointer ${
        isOpen 
          ? 'bg-blue-100 h-[100px]' 
          : 'bg-black h-[40px]'
      }`}
    >
      <div className="p-3 flex justify-between items-center">
        <span className={isOpen ? 'text-black' : 'text-white'}>
          {title}
        </span>
      </div>
      {children}
    </div>
  );
}
