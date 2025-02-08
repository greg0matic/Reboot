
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
      <div className="p-3 flex justify-between items-center">
        <span className={isOpen ? 'text-black' : 'text-white'}>
          {title}
        </span>
        <img 
          src={isOpen ? '/open_icon.png' : '/close_icon.png'} 
          alt={isOpen ? 'Open' : 'Close'} 
          className="w-8 h-8"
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
