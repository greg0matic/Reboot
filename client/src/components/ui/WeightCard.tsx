import React, { useState } from 'react';
import { NewChatResponse, WeighRequest } from "../../../../shared/schema";

import { Calendar } from '@/components/ui/calendar';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

interface WeightCardProps {
  isOpen: boolean;
  onToggle: () => void;
  authFetch: (url: string, options: any) => Promise<Response>;
  checked?: boolean;
  selectedDate?: Date;
  onStatusChange?: () => void;
  weight?: number;
}

export function WeightCard({ isOpen, onToggle, authFetch, checked = false, selectedDate, onStatusChange, weight }: WeightCardProps) {
  const [inputWeight, setInputWeight] = useState('');
  const [isLocallyChecked, setIsChecked] = React.useState(checked);
  const [displayWeight, setDisplayWeight] = useState<number | undefined>(weight);
  const [isMetric] = useState(() => {
    // Get user's locale region
    const region = new Intl.DateTimeFormat().resolvedOptions().locale;
    // US, Liberia, and Myanmar use imperial. We'll just check for US for now
    return !region.includes('US');
  });
  const [isDateDialogOpen, setIsDateDialogOpen] = useState(false);
  const [localSelectedDate, setLocalSelectedDate] = useState<Date | undefined>(new Date());

  const unit = isMetric ? 'kg' : 'lbs';

  // Update local state when checked prop changes
  React.useEffect(() => {
    setIsChecked(checked);
  }, [checked]);

  // When weight is successfully logged, update the checked state
  const updateCheckedState = () => {
    setIsChecked(true);
  };

  React.useEffect(() => {
    setDisplayWeight(weight);
  }, [weight]);

  const handleLogWeight = async () => {
    if (!inputWeight || isNaN(Number(inputWeight))) {
      alert("Please enter a valid weight");
      return;
    }

    try {
      // Convert to kg if user input is in pounds
      const weightKg = isMetric ? Number(inputWeight) : Number(inputWeight) * 0.45359237;

      // Use selectedDate if provided, otherwise use current date
      let date = selectedDate ? new Date(selectedDate) : new Date();
      const now = new Date();
      date.setHours(now.getHours(), now.getMinutes(), now.getSeconds(), now.getMilliseconds());

      const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;

      const req: WeighRequest = {
        weight_kg: weightKg,
        date: date,
        timezone: timezone
      };

      const resp = await authFetch('/api/weigh/new', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(req),
      });
      const response = await resp.json();

      // Update checked state
      updateCheckedState();
      setIsDateDialogOpen(false);
      onToggle();
      if (onStatusChange) {
        onStatusChange();
      }
    } catch (error) {
      console.error("Error logging weight:", error);
      alert("Failed to log weight. Please try again.");
    }
  };

  return (
    <div 
      onClick={onToggle}
      className={`w-full rounded-xl transition-all duration-300 cursor-pointer ${
        isLocallyChecked 
          ? 'bg-gray-100' 
          : 'bg-blue_component'
      } ${!isOpen ? 'h-[48px]' : 'shadow-md'}`}
    >
      <div className="px-3 relative flex items-center h-[48px]">
        {/* Closed State */}
        {!isOpen && (
          <div className="flex items-center justify-between w-full">
            <div className="flex items-center">
              <img 
                src={isLocallyChecked ? `${import.meta.env.BASE_URL}checked_icon.png` : `${import.meta.env.BASE_URL}unchecked_black_icon.png`}
                alt={isLocallyChecked ? "Checked" : "Unchecked"}
                className="w-8 h-8"
              />
              <span className="ml-2 text-base font-semibold text-black">
                Weight
              </span>
            </div>
            {displayWeight !== undefined && (
              <div className="flex items-baseline">
                <span className="text-2xl font-medium text-black">
                  {isMetric ? displayWeight.toFixed(1) : (displayWeight * 2.20462).toFixed(1)}
                </span>
                <span className="ml-1 text-base font-semibold text-black">
                  {unit}
                </span>
              </div>
            )}
          </div>
        )}
        
        {/* Open State */}
        {isOpen && (
          <div className="flex items-center justify-between w-full">
            <div className="flex items-center">
              <img 
                src={isLocallyChecked ? `${import.meta.env.BASE_URL}checked_icon.png` : `${import.meta.env.BASE_URL}unchecked_black_icon.png`}
                alt={isLocallyChecked ? "Checked" : "Unchecked"}
                className="w-8 h-8"
              />
              <span className="ml-2 text-base font-semibold text-black">
                Weight
              </span>
            </div>
            <img 
              src={`${import.meta.env.BASE_URL}close_icon.png`} 
              alt="Close"
              className="w-8 h-8"
            />
          </div>
        )}
      </div>
      {isOpen && (
        <div onClick={(e) => e.stopPropagation()} className="px-3 pb-3">
          <input
            type="number"
            value={inputWeight}
            onChange={(e) => setInputWeight(e.target.value)}
            placeholder={`Enter weight (${unit})`}
            className="w-full p-2 rounded-lg mb-2 border border-gray-200"
          />

          <button 
            onClick={handleLogWeight}
            className="w-full bg-black hover:bg-gray-800 text-white p-2 rounded-lg"
          >
            Log Weight
          </button>
        </div>
      )}
    </div>
  );
}