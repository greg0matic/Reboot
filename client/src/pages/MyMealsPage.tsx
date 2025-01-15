
import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { MessageCircle } from 'lucide-react';

interface Meal {
  id: number;
  name: string;
  meal_type: string;
  date: string | null;
  calories?: number;
}

export default function MyMealsPage() {
  const [meals, setMeals] = useState<Meal[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    fetch('/api/meals')
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          setMeals(data);
        } else {
          console.error('Expected array of meals, got:', data);
          setMeals([]);
        }
      })
      .catch(err => {
        console.error('Error fetching meals:', err);
        setMeals([]);
      });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    setIsLoading(true);
    try {
      // Handle message sending logic here
      setInput('');
    } catch (error) {
      console.error('Error sending message:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const filteredMeals = meals.filter(meal => 
    meal.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    meal.meal_type.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="flex flex-col h-full bg-[#F5F5F5] [background-image:radial-gradient(#E0E0E0_1.5px,transparent_1.5px)] [background-size:16px_16px]">
      <div className="p-4 border-b border-gray-200">
        <Input
          type="text"
          placeholder="Find a meal..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full bg-white"
        />
      </div>

      <div className="flex-1 overflow-y-auto p-4 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
        <div className="space-y-3">
          {filteredMeals.map((meal) => {
            let totalCalories = 0;
            try {
              // Handle both string and already parsed components
              const components = typeof meal.components === 'string' 
                ? JSON.parse(meal.components) 
                : meal.components;
              totalCalories = components[0]?.metrics?.calories || 0;
            } catch (e) {
              console.error('Error parsing meal components:', e);
            }
            
            return (
              <Card key={meal.id} className="p-4 bg-white">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="font-medium text-lg text-gray-900">{meal.name}</div>
                    <div className="text-sm text-gray-500 capitalize mt-0.5">{meal.meal_type}</div>
                  </div>
                  <div className="text-sm font-medium text-gray-900">
                    {Math.round(totalCalories)} cal
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </div>

      <div className="p-4 border-t border-gray-200">
        <form onSubmit={handleSubmit}>
          <div className="relative">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Chat with your coach..."
              className="w-full resize-none bg-white rounded-xl pl-4 pr-12 py-3 focus:outline-none border-0 text-gray-900 placeholder-gray-500"
              rows={1}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmit(e);
                }
              }}
            />
            <button
              type="submit"
              disabled={isLoading}
              className="absolute right-2 bottom-2.5 p-1.5 rounded-lg hover:bg-gray-100 transition-colors text-gray-900 hover:text-gray-700 disabled:opacity-50"
            >
              {isLoading ? (
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-gray-900 border-t-transparent" />
              ) : (
                <MessageCircle className="h-5 w-5" />
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
