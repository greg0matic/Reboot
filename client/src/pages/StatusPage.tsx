import React from 'react';
//import { useNavigationStack } from '../hooks/use-navigation-stack'; //Removed as it's not defined and not essential for basic functionality.
import { MessageCircle } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

interface StatusPageProps {
  handleSendMessage?: (message: string, showUserMessage?: boolean) => void;
  setCurrentPage?: (page: 'plan' | 'goals' | 'meal' | 'my_meals' | 'tracking' | 'nutrition' | 'exercise' | 'status') => void;
  onBack?: () => void;
}

export default function StatusPage({ handleSendMessage, setCurrentPage }: StatusPageProps) {
  return (
    <div className="min-h-screen bg-[#F2F6FC]">
      <div className="px-4 pt-4">
        {/* Header */}
        <div className="text-center mb-8">
          <button 
            onClick={() => {
              window.location.hash = '#/developers';
              window.scrollTo(0, 0);
            }} 
            className="bg-black hover:bg-gray-800 transition-colors text-white w-24 h-24 rounded-full flex items-center justify-center mx-auto text-4xl font-bold mt-[30px] cursor-pointer"
          >
            Y
          </button>
          <h2 className="text-[40px] text-black text-center mt-2">On a roll!</h2>
        </div>

        {/* Stats Grid -  retained from original, as edited code omits it */}
        <div className="flex gap-2 items-start">
          {/* This Week Card */}
          <div className="flex-1 bg-blue-500 text-white px-4 pb-4 pt-2 rounded-xl">
            <div className="text-[12pt] font-semibold">This Week</div>
            <div className="text-[48pt] font-bold text-center leading-none">75<span className="text-[30pt] font-normal">%</span></div>
            <div className="text-[12pt] mb-2 text-center">deficit tracking</div>
            <ul className="text-[12pt] flex flex-col gap-1">
              <li>• 1 day over target</li>
              <li>• No surplus days</li>
              <li>• 50% fewer snacks</li>
              <li>• No deserts</li>
              <li>• 50% less carbs</li>
            </ul>
          </div>

          {/* Right Column Stats */}
          <div className="space-y-2 w-[130px]">
            <Dialog>
              <DialogTrigger>
                <div className="bg-black hover:bg-gray-800 cursor-pointer text-white p-2 rounded-lg text-center w-[130px]">
                  Discuss a Meal
                </div>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Select Meal Type</DialogTitle>
                </DialogHeader>
                <div className="flex flex-col gap-2">
                  {['Breakfast', 'Lunch', 'Dinner', 'Snack', 'Dessert'].map((mealType) => (
                    <button
                      key={mealType}
                      className="w-full p-3 text-left text-white hover:bg-gray-100 hover:text-gray-900 rounded-lg"
                      onClick={() => {
                        const message = `You are an assistant that always outputs responses as JSON objects. I'd like to discuss ${mealType} with you. Can you provide me with a list of healthy, low calorie options using bubble_answers please? When I've selected my main meal item, ask me about that item if it has sub components if appropriate (e.g. a hamburger has a patty and bun, and a pizza has a crust type), then ask about toppings, sides and drinks. Thanks for your help.`;
                        handleSendMessage(message, false);
                        setCurrentPage('meal');
                      }}
                    >
                      {mealType}
                    </button>
                  ))}
                </div>
              </DialogContent>
            </Dialog>
            <div className="bg-blue-100 px-4 pb-4 pt-2 rounded-xl w-[130px]">
              <div className="text-[12pt] font-semibold text-black">Today</div>
              <div className="text-[40pt] font-bold text-black text-center leading-none">350</div>
              <div className="text-sm text-black text-center">calories</div>
              <div className="text-sm text-black text-center">available today</div>
            </div>
            <div className="bg-black text-white p-3 rounded-lg w-[130px]">
              <div>Inspiration</div>
              <div className="text-sm">1 new, 2 unread</div>
            </div>
          </div>
        </div>

        {/* Progress Section */}
        <div className="flex flex-col flex-1">
          <h2 className="text-[32px] my-8 text-black text-center">Watch the snacking!</h2>
          <div className="flex-1 bg-white rounded-xl flex flex-col">
            <img 
              src="src/assets/10 week graph mockup.png"
              alt="10 week progress graph"
              className="flex-1 w-full h-full object-contain"
            />
          </div>
        </div>
      </div>
    </div>
  );
}