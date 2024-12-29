
import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { MessageCircle } from 'lucide-react';

interface Meal {
  id: number;
  name: string;
  meal_type: string;
  date: string;
  calories: number;
}

export default function MyMealsPage() {
  const [meals, setMeals] = useState<Meal[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    fetch('/api/meals')
      .then(res => res.json())
      .then(data => setMeals(data))
      .catch(err => console.error('Error fetching meals:', err));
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

  const groupMealsByDate = (meals: Meal[]) => {
    const groups: { [key: string]: Meal[] } = {
      'No Date': []
    };
    
    meals.forEach(meal => {
      const date = meal.date ? new Date(meal.date).toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'short',
        day: 'numeric'
      }) : 'No Date';
      
      if (!groups[date]) {
        groups[date] = [];
      }
      groups[date].push(meal);
    });
    
    return groups;
  };

  const filteredMeals = meals.filter(meal => 
    meal.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    meal.meal_type.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const groupedMeals = groupMealsByDate(filteredMeals);

  return (
    <div className="flex flex-col h-full bg-[#F2F6FC] [background-image:radial-gradient(#E2E7F3_1.5px,transparent_1.5px)] [background-size:16px_16px]">
      <div className="p-4 border-b border-gray-200">
        <Input
          type="text"
          placeholder="Find a meal..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full bg-white"
        />
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {Object.entries(groupedMeals).map(([date, meals]) => (
          <div key={date}>
            <div className="flex justify-between items-center mb-2">
              <h2 className="text-lg font-semibold">{date}</h2>
              <span className="text-sm text-gray-500">
                {meals.reduce((total, meal) => total + (meal.calories || 0), 0)} calories
              </span>
            </div>
            <div className="space-y-2">
              {meals.map((meal, index) => (
                <Card key={index} className="p-3 bg-white">
                  <div className="flex justify-between items-center">
                    <div>
                      <div className="font-medium">{meal.meal_type}</div>
                      <div className="text-sm text-gray-600">{meal.name}</div>
                    </div>
                    <div className="text-sm text-gray-500">{meal.calories} calories</div>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        ))}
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
