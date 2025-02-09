import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { NavLink } from 'react-router-dom';
import { MealSuggestion } from './MealSuggestion';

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
          : 'bg-black h-[48px]'
      }`}
    >
      <div className="px-3 relative flex items-center justify-between h-[48px]">
        <div className="flex items-center">
          <img 
            src={isOpen ? "/unchecked_black_icon.png" : "/unchecked_icon.png"}
            alt="Unchecked"
            className="w-8 h-8"
          />
          <span className={`text-base font-semibold ml-2 ${isOpen ? 'text-black' : 'text-white'}`}>
            {title}
          </span>
        </div>
        <img 
          src={isOpen ? '/close_icon.png' : '/open_icon.png'} 
          alt={isOpen ? 'Close' : 'Open'} 
          className="w-8 h-8"
        />
      </div>
      {isOpen && (
        <div onClick={(e) => e.stopPropagation()} className="h-[52px] flex flex-col justify-between">
          <MealSuggestion title="Grilled chicken with rice and vegetables" />
          <div className="px-3 mb-2">
            <div className="flex justify-end">
              <NavLink to={`/meal/${title}`}>
                <div className="bg-black hover:bg-gray-800 cursor-pointer text-white p-2 rounded-lg text-center w-[130px]">
                  Create Meal
                </div>
              </NavLink>
            </div>
          </div>
        </div>
      )}
      {children}
    </div>
  );
}