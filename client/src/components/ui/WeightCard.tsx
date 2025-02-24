
import React, { useState } from 'react';

interface WeightCardProps {
  isOpen: boolean;
  onToggle: () => void;
  authFetch: (url: string, options: any) => Promise<Response>;
  checked?: boolean;
}

export function WeightCard({ isOpen, onToggle, authFetch, checked = false }: WeightCardProps) {
  const [weight, setWeight] = useState('');
  const [isLocallyChecked, setIsChecked] = React.useState(checked);

  const handleLogWeight = async (e: React.MouseEvent) => {
    e.stopPropagation();
    
    try {
      const response = await authFetch('/api/weight/log', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          weight: parseFloat(weight),
          date: new Date().toISOString()
        })
      });

      if (!response.ok) {
        throw new Error('Failed to log weight');
      }

      setIsChecked(true);
      onToggle();
    } catch (error) {
      console.error('Error logging weight:', error);
      alert('Failed to log weight');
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
            placeholder="Enter weight (lbs)"
            className="w-full p-2 rounded-lg mb-2 border border-gray-200"
          />
          <button 
            onClick={handleLogWeight}
            className="w-full bg-black hover:bg-gray-800 text-white p-2 rounded-lg"
          >
            Log
          </button>
        </div>
      )}
    </div>
  );
}
