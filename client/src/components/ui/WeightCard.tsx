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
}

export function WeightCard({ isOpen, onToggle, authFetch, checked = false }: WeightCardProps) {
  const [weight, setWeight] = useState('');
  const [isLocallyChecked, setIsChecked] = React.useState(checked);
  const [isMetric] = useState(() => {
    // Get user's locale region
    const region = new Intl.DateTimeFormat().resolvedOptions().locale;
    // US, Liberia, and Myanmar use imperial. We'll just check for US for now
    return !region.includes('US');
  });
  const [isDateDialogOpen, setIsDateDialogOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());

  const unit = isMetric ? 'kg' : 'lbs';

  const handleLogWeight = async (date: Date = new Date()) => {
    if (!weight || isNaN(Number(weight))) {
      alert("Please enter a valid weight");
      return;
    }
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const weightNum = Number(weight);
    let weightInKg = isMetric ? weightNum : weightNum * 0.45359237; // Convert lbs to kg if needed
    let req: WeighRequest = {
      weight_kg: weightInKg,
      date: date,
      timezone: timezone,
    };
    
    try {
      const resp = await authFetch('/api/weigh/new', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(req),
      });
      const response = await resp.json();
      
      setIsChecked(true);
      setIsDateDialogOpen(false);
      onToggle();
    } catch (error) {
      console.error("Error logging weight:", error);
      alert("Failed to log weight. Please try again.");
    }
  };

  return (
    <div 
      onClick={onToggle}
      className={`w-full rounded-xl transition-all duration-300 cursor-pointer ${
        isOpen 
          ? 'bg-blue_component' 
          : 'bg-black h-[48px]'
      }`}
    >
      <div className="px-3 relative flex items-center justify-between h-[48px]">
        <div className="flex items-center">
          <img 
            src={isLocallyChecked ? (isOpen ? "/checked_icon.png" : "/check_icon_white.png") : (isOpen ? "/unchecked_black_icon.png" : "/unchecked_icon.png")}
            alt={isLocallyChecked ? "Checked" : "Unchecked"}
            className="w-8 h-8"
          />
          <span className={`text-base font-semibold ml-2 ${isOpen ? 'text-black' : 'text-white'}`}>
            Weight
          </span>
        </div>
        <img 
          src={isOpen ? '/close_icon.png' : '/open_icon.png'} 
          alt={isOpen ? 'Close' : 'Open'} 
          className="w-8 h-8"
        />
      </div>
      {isOpen && (
        <div onClick={(e) => e.stopPropagation()} className="px-3 pb-3">
          <input
            type="number"
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
            placeholder={`Enter weight (${unit})`}
            className="w-full p-2 rounded-lg mb-2 border border-gray-200"
          />
          
          <Dialog open={isDateDialogOpen} onOpenChange={setIsDateDialogOpen}>
            <DialogTrigger asChild>
              <button 
                className="w-full bg-black hover:bg-gray-800 text-white p-2 rounded-lg"
              >
                Log Weight
              </button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Select Date</DialogTitle>
              </DialogHeader>
              <div className="flex flex-col gap-3 py-4">
                <button 
                  onClick={() => handleLogWeight(new Date())} 
                  className="w-full bg-black hover:bg-gray-900 text-white font-bold py-3 px-4 rounded"
                >
                  Today
                </button>
                <button 
                  onClick={() => handleLogWeight(new Date(Date.now() - 86400000))} 
                  className="w-full bg-black hover:bg-gray-900 text-white font-bold py-3 px-4 rounded"
                >
                  Yesterday
                </button>
                <button 
                  onClick={() => {
                    const dialogContent = document.querySelector('[role="dialog"]');
                    if (dialogContent) {
                      const calendar = dialogContent.querySelector('.custom-date');
                      if (calendar) {
                        calendar.classList.toggle('hidden');
                      }
                    }
                  }} 
                  className="w-full bg-gray-200 hover:bg-gray-300 text-gray-700 font-bold py-3 px-4 rounded"
                >
                  Custom Date
                </button>
                <div className="custom-date hidden">
                  <Calendar 
                    mode="single"
                    selected={selectedDate}
                    onSelect={setSelectedDate}
                    className="rounded-md border"
                  />
                  <div className="flex justify-end mt-4">
                    <button 
                      onClick={() => selectedDate && handleLogWeight(selectedDate)} 
                      className={`w-full font-bold py-3 px-4 rounded ${
                        selectedDate 
                        ? 'bg-black hover:bg-gray-900 text-white' 
                        : 'bg-gray-200 hover:bg-gray-300 text-gray-700'
                      }`}
                    >
                      Log for Selected Date
                    </button>
                  </div>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      )}
    </div>
  );
}