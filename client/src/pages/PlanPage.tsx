import React, { useState } from 'react';
import { Card } from '@/components/ui/card';
import { MessageCircle, Save } from 'lucide-react';

export default function PlanPage() {
  const [messages, setMessages] = useState<any[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<number | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
  };
  return (
    <div className="flex flex-col h-full bg-[#F2F6FC] [background-image:radial-gradient(#E2E7F3_1.5px,transparent_1.5px)] [background-size:16px_16px]">
      <div className="flex px-4 pt-4">
        <Card className="p-4 pl-4 pr-2 bg-transparent border-0 shadow-none whitespace-nowrap flex-none">
          <div className="text-4xl font-bold text-black">40</div>
          <div className="text-xs text-gray-500">lb weight reduction goal</div>
        </Card>
        <Card className="p-4 bg-transparent border-0 shadow-none text-right flex-1">
          <div className="text-4xl font-bold text-black">2,500</div>
          <div className="text-xs text-gray-500">current calories/day</div>
        </Card>
      </div>
      
      <div className="flex-grow space-y-2 px-4">
        <Card 
          className={`px-2 pt-2 pb-4 bg-white cursor-pointer transition-all ${selectedPlan === 0 ? 'border-[3px] border-blue-500' : 'border-0'}`}
          onClick={() => setSelectedPlan(0)}
        >
          <div className="space-y-2">
            <div className="flex justify-between items-start bg-white rounded-lg px-1">
              <div>
                <h2 className="text-xl font-bold text-gray-900">Gradual Plan</h2>
                <p className="text-xs text-gray-600">Perfect for building long-term habits.</p>
              </div>
              <div className="flex flex-col items-center">
                <div className="text-4xl font-bold text-black">12</div>
                <div className="text-xs text-gray-600">months</div>
              </div>
            </div>
            <div className="flex gap-2">
              <div className="bg-transparent rounded-lg px-1 flex-none">
                <div className="text-4xl font-bold text-black">400</div>
                <div className="text-xs text-gray-600">calorie/day</div>
                <div className="text-xs text-gray-600">reduction</div>
              </div>
              <div className="bg-transparent rounded-lg px-1 flex-1">
                <ul className="text-sm text-gray-600 list-disc ml-4 space-y-1">
                  <li>less snacking and limited deserts</li>
                  <li>meal tweaking</li>
                  <li>occasional meal substitution</li>
                </ul>
              </div>
            </div>
          </div>
        </Card>
        
        <Card 
          className={`px-2 pt-2 pb-4 bg-white cursor-pointer transition-all ${selectedPlan === 1 ? 'border-[3px] border-blue-500' : 'border-0'}`}
          onClick={() => setSelectedPlan(1)}
        >
          <div className="space-y-2">
            <div className="flex justify-between items-start bg-white rounded-lg px-1">
              <div>
                <h2 className="text-xl font-bold text-gray-900">Steady Plan</h2>
                <p className="text-xs text-gray-600">Balanced approach for steady progress.</p>
              </div>
              <div className="flex flex-col items-center">
                <div className="text-4xl font-bold text-black">8</div>
                <div className="text-xs text-gray-600">months</div>
              </div>
            </div>
            <div className="flex gap-2">
              <div className="bg-transparent rounded-lg px-1 flex-none">
                <div className="text-4xl font-bold text-black">750</div>
                <div className="text-xs text-gray-600">calorie/day</div>
                <div className="text-xs text-gray-600">reduction</div>
              </div>
              <div className="bg-transparent rounded-lg px-1 flex-1">
                <ul className="text-sm text-gray-600 list-disc ml-4 space-y-1">
                  <li>structured meal planning</li>
                  <li>regular meal substitution</li>
                  <li>portion control focus</li>
                </ul>
              </div>
            </div>
          </div>
        </Card>
        
        <Card 
          className={`px-2 pt-2 pb-4 bg-white cursor-pointer transition-all ${selectedPlan === 2 ? 'border-[3px] border-blue-500' : 'border-0'}`}
          onClick={() => setSelectedPlan(2)}
        >
          <div className="space-y-2">
            <div className="flex justify-between items-start bg-white rounded-lg px-1">
              <div>
                <h2 className="text-xl font-bold text-gray-900">Focused Plan</h2>
                <p className="text-xs text-gray-600">Accelerated results with dedication.</p>
              </div>
              <div className="flex flex-col items-center">
                <div className="text-4xl font-bold text-black">4</div>
                <div className="text-xs text-gray-600">months</div>
              </div>
            </div>
            <div className="flex gap-2">
              <div className="bg-transparent rounded-lg px-1 flex-none">
                <div className="text-4xl font-bold text-black">1,000</div>
                <div className="text-xs text-gray-600">calorie/day</div>
                <div className="text-xs text-gray-600">reduction</div>
              </div>
              <div className="bg-transparent rounded-lg px-1 flex-1">
                <ul className="text-sm text-gray-600 list-disc ml-4 space-y-1">
                  <li>meal replacement focus</li>
                  <li>strict portion control</li>
                  <li>structured eating schedule</li>
                </ul>
              </div>
            </div>
          </div>
        </Card>
      </div>
      <div className="flex-grow"></div>
      <div className="px-4 py-0">
        <button 
          className={`flex items-center justify-center gap-3 w-full ${selectedPlan !== null ? 'bg-blue-600 hover:bg-blue-700' : 'bg-gray-400 hover:bg-gray-500'} text-white px-6 py-3 rounded-lg text-lg`}
        >
          <Save className="h-6 w-6" />
          Select Plan
        </button>
      </div>
      <div className="flex-none p-4">
        <form onSubmit={handleSubmit}>
          <div className="relative">
            <textarea
              placeholder="Chat with your coach..."
              className="w-full resize-none bg-white rounded-xl pl-4 pr-12 py-3 focus:outline-none border-0 text-gray-900 placeholder-gray-500"
              rows={1}
            />
            <button
              type="submit"
              className="absolute right-2 bottom-2.5 p-1.5 rounded-lg hover:bg-gray-100 transition-colors text-gray-900 hover:text-gray-700"
            >
              <MessageCircle className="h-5 w-5" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}