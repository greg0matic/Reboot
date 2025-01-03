import React, { useState } from 'react';
import { Card } from '@/components/ui/card';
import { MessageCircle, Save } from 'lucide-react';
import { Plan, PlanMetrics } from '@/types';
import { useLocation } from 'wouter';
import { useToast } from '@/hooks/use-toast'; // Updated import

const PLANS: Plan[] = [
  {
    id: 0,
    name: 'Gradual Plan',
    metrics: { calories: 400, fat: 0, protein: 0, carbs: 0 },
    duration: 12
  },
  {
    id: 1,
    name: 'Steady Plan',
    metrics: { calories: 750, fat: 0, protein: 0, carbs: 0 },
    duration: 8
  },
  {
    id: 2,
    name: 'Focused Plan',
    metrics: { calories: 1000, fat: 0, protein: 0, carbs: 0 },
    duration: 4
  }
];

export default function PlanPage() {
  const [messages, setMessages] = useState<any[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<number | null>(null);
  const [, setLocation] = useLocation(); // Updated hook

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
  };

  const { toast } = useToast();
  const handleSavePlan = async () => {
    if (selectedPlan === null) return;
    
    const plan = PLANS[selectedPlan];
    localStorage.setItem('selectedPlan', JSON.stringify(plan));
    toast({
      title: "Plan Saved",
      description: `${plan.name} has been selected as your plan.`
    });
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
        {PLANS.map((plan, index) => (
          <Card 
            key={plan.id}
            className={`px-2 pt-2 pb-4 bg-white cursor-pointer transition-all ${selectedPlan === index ? 'border-[3px] border-blue-500' : 'border-0'}`}
            onClick={() => setSelectedPlan(index)}
          >
            <div className="space-y-2">
              <div className="flex justify-between items-start bg-white rounded-lg px-1">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">{plan.name}</h2>
                  <p className="text-xs text-gray-600">Perfect for building long-term habits.</p>
                </div>
                <div className="flex flex-col items-center">
                  <div className="text-4xl font-bold text-black">{plan.duration}</div>
                  <div className="text-xs text-gray-600">months</div>
                </div>
              </div>
              <div className="flex gap-2">
                <div className="bg-transparent rounded-lg px-1 flex-none">
                  <div className="text-4xl font-bold text-black">{plan.metrics.calories}</div>
                  <div className="text-xs text-gray-600">calorie/day</div>
                  <div className="text-xs text-gray-600">reduction</div>
                </div>
                <div className="bg-transparent rounded-lg px-1 flex-1">
                  <ul className="text-sm text-gray-600 list-disc ml-4 space-y-1">
                    <li>no snacking</li>
                    <li>limited carbs</li>
                    <li>only 1 or two meals/day</li>
                  </ul>
                </div>
              </div>
            </div>
          </Card>
        ))}
      </div>
      <div className="flex-grow"></div>
      <div className="px-4 py-0">
        {selectedPlan !== null && (
          <div className="mb-3 text-center text-sm text-green-600 font-medium bg-green-50 py-2 rounded-lg">
            Plan saved successfully!
          </div>
        )}
        <button 
          onClick={handleSavePlan}
          className={`flex items-center justify-center gap-3 w-full ${selectedPlan !== null ? 'bg-blue-600 hover:bg-blue-700' : 'bg-gray-400 hover:bg-gray-500'} text-white px-6 py-3 rounded-lg text-lg`}
          disabled={selectedPlan === null}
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