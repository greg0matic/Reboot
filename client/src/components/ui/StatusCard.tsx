import React, {useEffect} from 'react';
import { v4 as uuidv4 } from 'uuid';

import {NavLink, useNavigate} from 'react-router-dom';
import { MealSuggestion } from './MealSuggestion';
import {MealRequest, MealResponse, MealType, NewChatRequest, NewChatResponse} from "../../../../shared/schema";
import {useChatCache} from "@/contexts/ChatContext";

interface StatusCardProps {
  mealType: MealType;
  title: string;
  isOpen: boolean;
  onToggle: () => void;
  children?: React.ReactNode;
  authFetch: (url: string, options: any) => Promise<Response>;
  checked?: boolean;
  selectedDate?: Date;
  onStatusChange?: () => void;
  calories?: number;
}

export function StatusCard({ mealType, title, isOpen, onToggle, children, authFetch, checked = false, selectedDate, onStatusChange, calories }: StatusCardProps) {
  const [isLocallyChecked, setIsChecked] = React.useState(checked);
  const [isThinking, setIsThinking] = React.useState(false);
  const [mealResponse, setMealResponse] = React.useState<MealResponse|null>();
  const navigate = useNavigate();
  const [createChat, getChat] = useChatCache();

  React.useEffect(() => {
    setIsChecked(checked);
  }, [checked, selectedDate]);

  React.useEffect(() => {
    if (!isOpen) {
      setMealResponse(null);
      setIsThinking(false);
      return;
    }
    let cancel = false;
    const req: MealRequest = {
      mealType: mealType
    }
    const fetchData = async () => {
      const resp = await authFetch('/api/meal/new', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(req),
      });
      const response = await resp.json() as MealResponse;
      if (cancel) {
        return;
      }
      setMealResponse(response);
      setIsThinking(false);
    }
    setIsThinking(true);
    fetchData();
    return () => cancel = true;
  }, [isOpen]);

  React.useEffect(() => {
    if (!isOpen) {
      return;
    }


    setIsThinking(true);
  }, [isOpen]);

  const handleCreateMeal = (preset: string) => {
    const chatId = createChat(authFetch, mealType, preset);
    navigate(`/meal/${mealType}/${chatId}`, { state: { selectedDate } });
  }

  const handleSkipMeal = async (e: React.MouseEvent) => {
    e.stopPropagation();

    try {
      const chatId = await createChat(authFetch, mealType, 'skip');
      
      if (!chatId) {
        throw new Error('Failed to create chat');
      }

      const consumeRequest = {
        chatId: chatId,
        mealType: mealType,
        date: selectedDate?.toISOString() || new Date().toISOString(),
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
      };

      const consumeResponse = await authFetch('/api/chat/consume', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(consumeRequest)
      });

      if (!consumeResponse.ok) {
        const errorText = await consumeResponse.text();
        throw new Error(`Failed to log skipped meal: ${consumeResponse.status} ${errorText}`);
      }

      await consumeResponse.json();
      setIsChecked(true);
      onToggle();
      if (onStatusChange) {
        onStatusChange();
      }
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
                {title}
              </span>
            </div>
            {calories !== undefined && (
              <div className="flex items-baseline">
                <span className="text-2xl font-medium text-black">
                  {Math.round(calories)}
                </span>
                <span className="ml-1 text-base font-semibold text-black">
                  cal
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
                {title}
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

      {isOpen && isThinking && "Thinking...."}

      {isOpen && mealResponse && (
        <div>
          {mealResponse.meals.map((meal, index) => (
              <div key={meal.name} onClick={(evt) => handleCreateMeal(meal.name)}>
                <MealSuggestion title={meal.name} calories={meal.calories} />
              </div>
          ))}
        </div>
      )}

      {isOpen && (
        <div className="px-3">
          <div className="flex flex-col">
            <div className="flex justify-between gap-2">
              <button
                onClick={handleSkipMeal}
                className="bg-gray-200 hover:bg-gray-300 cursor-pointer text-gray-700 p-2 rounded-lg text-center flex-1 my-2"
              >
                Skip Meal
              </button>
              <div onClick={(evt) => handleCreateMeal("")} className="flex-1">
                <div
                     className="bg-black hover:bg-gray-800 cursor-pointer text-white p-2 rounded-lg text-center w-full my-2">
                  Create Meal
                </div>
              </div>
            </div>
            <button
              className="bg-gray-200 hover:bg-gray-300 cursor-pointer text-gray-700 p-2 rounded-lg text-center w-full mb-2"
              onClick={async (evt) => {
                evt.stopPropagation();
                const yesterday = new Date(selectedDate);
                yesterday.setDate(yesterday.getDate() - 1);
                const startTime = new Date(yesterday.setHours(0, 0, 0, 0));
                const endTime = new Date(yesterday.setHours(23, 59, 59, 999));

                const response = await authFetch(`/api/consumed?startTime=${startTime.toISOString()}&endTime=${endTime.toISOString()}`);
                const meals = await response.json();

                const yesterdayMeal = meals.find(m => m.mealType === mealType);
                if (!yesterdayMeal) {
                  alert('No meal logged for yesterday');
                  return;
                }

                await authFetch('/api/chat/consume', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    chatId: yesterdayMeal.chatId,
                    mealType,
                    date: selectedDate.toISOString(),
                    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
                  })
                });

                setIsChecked(true);
                onToggle();
              }}
            >
              Same as yesterday
            </button>
          </div>
        </div>
      )}
    </div>
  );
}