import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { NavLink } from 'react-router-dom';
import { MealSuggestion } from './MealSuggestion';

interface StatusCardProps {
  title: string;
  isOpen: boolean;
  onToggle: () => void;
  children?: React.ReactNode;
  authFetch: (url: string, options: any) => Promise<Response>;
  isChecked?: boolean;
  calories?: number; // Added calories prop
}

// Assumed authFetch function (needs to be defined elsewhere in your project)
async function authFetch(url: string, options: RequestInit = {}) {
  const token = localStorage.getItem('token');
  if (token) {
    options.headers = {
      ...options.headers,
      'Authorization': `Bearer ${token}`
    };
  }
  return fetch(url, options);
}


export function StatusCard({ title, isOpen, onToggle, children, authFetch, checked = false, calories }: StatusCardProps) {
  const [isLocallyChecked, setIsChecked] = React.useState(checked);

  React.useEffect(() => {
    setIsChecked(checked);
  }, [checked]);

  const handleSkipMeal = async (e: React.MouseEvent) => {
    e.stopPropagation();

    try {
      // Create a new chat
      const chatResp = await authFetch('/api/chat/new', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          mealType: title.toLowerCase()
        })
      });

      if (!chatResp.ok) {
        const errorData = await chatResp.json();
        throw new Error(`Failed to create chat: ${errorData.message || chatResp.statusText}`);
      }

      const { chatId } = await chatResp.json();
      if (!chatId) {
        throw new Error('No chat ID received from server');
      }

      // Log the skipped meal
      const consumeResponse = await authFetch('/api/chat/consume', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          chatId,
          mealType: title.toLowerCase(),
          mealName: "skipped",
          date: new Date().toISOString()
        })
      });

      if (!consumeResponse.ok) {
        const errorData = await consumeResponse.json();
        throw new Error(`Failed to log skipped meal: ${errorData.error || consumeResponse.statusText}`);
      }

      setIsChecked(true);
      onToggle();
    } catch (error) {
      console.error('Error skipping meal:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      alert(`Failed to skip meal: ${errorMessage}`);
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
          {calories && ( // Conditionally render calories
            <span className={`text-base font-semibold mr-2 ${isOpen ? 'text-black' : 'text-white'}`}>
              {Math.round(calories)} cal
            </span>
          )}
          <img 
            src={isLocallyChecked ? (isOpen ? "/checked_icon.png" : "/check_icon_white.png") : (isOpen ? "/unchecked_black_icon.png" : "/unchecked_icon.png")}
            alt={isLocallyChecked ? "Checked" : "Unchecked"}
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
        <div onClick={(e) => e.stopPropagation()}>
          {title === 'Breakfast' && (
            <>
              <MealSuggestion title="Oatmeal with berries and honey" calories={240} />
              <MealSuggestion title="Greek yogurt with granola" calories={180} />
              <MealSuggestion title="Whole grain toast with avocado" calories={220} />
            </>
          )}
          {title === 'Lunch' && (
            <>
              <MealSuggestion title="Turkey and avocado sandwich" calories={280} />
              <MealSuggestion title="Tuna salad with mixed greens" calories={240} />
              <MealSuggestion title="Vegetable soup with crackers" calories={190} />
            </>
          )}
          {title === 'Dinner' && (
            <>
              <MealSuggestion title="Grilled chicken with rice and vegetables" calories={325} />
              <MealSuggestion title="Greek salad with feta and olives" calories={220} />
              <MealSuggestion title="Quinoa bowl with roasted vegetables" calories={280} />
            </>
          )}
          <div className="px-3">
            <div className="flex justify-between gap-2">
              <button 
                onClick={handleSkipMeal}
                className="bg-gray-200 hover:bg-gray-300 cursor-pointer text-gray-700 p-2 rounded-lg text-center flex-1 my-2"
              >
                Skip Meal
              </button>
              <NavLink to={`/meal/${title}`} className="flex-1">
                <div className="bg-black hover:bg-gray-800 cursor-pointer text-white p-2 rounded-lg text-center w-full my-2">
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