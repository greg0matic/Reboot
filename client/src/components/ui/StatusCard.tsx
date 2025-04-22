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
}

export function StatusCard({ mealType, title, isOpen, onToggle, children, authFetch, checked = false, selectedDate }: StatusCardProps) {
  const [isLocallyChecked, setIsChecked] = React.useState(checked);
  const [isThinking, setIsThinking] = React.useState(false);
  const [mealResponse, setMealResponse] = React.useState<MealResponse|null>();
  const navigate = useNavigate();
  const [createChat, getChat] = useChatCache();

  React.useEffect(() => {
    setIsChecked(checked);
  }, [checked]);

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

    console.log('Skipping meal:', {mealType, selectedDate});

    try {
      // Create a new chat
      const chatId = uuidv4();
      const newChatRequest = {
        chatId,
        mealType: mealType
      };

      console.log('Starting chat creation...');
      let chatId2;
      try {
        chatId2 = createChat(authFetch, mealType, 'skip');
        console.log('Chat ID generated:', chatId2);
      } catch (error) {
        console.log('Error creating chat:', error);
        return;
      }

      try {
        const chatResp = await authFetch('/api/chat/new', {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(newChatRequest)
        });

        if (!chatResp.ok) {
          const errorText = await chatResp.text();
          console.log('Failed to create chat:', {
            status: chatResp.status,
            error: errorText,
            request: newChatRequest
          });
          return;
        }
      } catch (error) {
        console.log('Error checking chat response:', error);
        return;
      }


      if (!chatId2) {
        console.log('No chat ID received from server');
        return;
      }

      // Log the skipped meal
      const consumeRequest = {
        chatId: chatId2,
        mealType: mealType,
        date: selectedDate?.toISOString() || new Date().toISOString(),
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
      };
      console.log('Consuming meal:', consumeRequest);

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

      const consumeData = await consumeResponse.json();
      console.log('Meal consumed:', consumeData);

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