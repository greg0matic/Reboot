
import { useEffect, useState } from 'react';
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";

interface Meal {
  id: number;
  name: string;
  meal_type: string;
  date: string;
  type: string;
  components: string;
  created_at: string;
}

export default function MyMealsPage() {
  const [meals, setMeals] = useState<Meal[]>([]);

  useEffect(() => {
    fetch('/api/meals')
      .then(response => response.json())
      .then(data => {
        console.log('Fetched meals:', data);
        setMeals(data);
      })
      .catch(error => console.error('Error fetching meals:', error));
  }, []);

  return (
    <div className="flex flex-col h-full">
      <Input 
        type="search"
        placeholder="Find a meal..."
        className="mb-4"
      />
      <div className="space-y-2">
        {meals.map((meal) => (
          <Card key={meal.id} className="p-4">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="font-semibold text-lg">{meal.name}</h3>
                <p className="text-gray-500">{meal.meal_type}</p>
              </div>
              <div className="text-right">
                <span className="font-semibold">
                  {JSON.parse(meal.components).reduce((acc: number, curr: any) => 
                    acc + (curr.metrics?.calories || 0), 0)} cal
                </span>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
