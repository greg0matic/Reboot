
import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { NavLink } from 'react-router-dom';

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
      <div className="p-3 relative">
        <div className="flex justify-center">
          {!isOpen && (
            <img 
              src="/unchecked_icon.png"
              alt="Unchecked"
              className="w-8 h-8 absolute top-1/2 left-3 -translate-y-1/2"
            />
          )}
          <span className={isOpen ? 'text-black' : 'text-white'}>
            {title}
          </span>
        </div>
        <img 
          src={isOpen ? '/close_icon.png' : '/open_icon.png'} 
          alt={isOpen ? 'Close' : 'Open'} 
          className="w-8 h-8 absolute top-3 right-3"
        />
      </div>
      {isOpen && (
        <div className="px-3 pb-3" onClick={(e) => e.stopPropagation()}>
          <NavLink to={`/meal/${title}`}>
            <div className="bg-black hover:bg-gray-800 cursor-pointer text-white p-2 rounded-lg text-center w-[130px]">
              Discuss a Meal
            </div>
          </NavLink>
        </div>
      )}
      {children}
    </div>
  );
}
