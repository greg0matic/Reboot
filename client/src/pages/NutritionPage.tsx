
import { Card } from '@/components/ui/card';
import type { MealBubble } from '@/components/ChatInterface';
import { useEffect, useState } from 'react';

interface MealComponent {
  name: string;
  description: string;
  metrics: {
    calories: number;
    fat_g: number;
    protein_g: number;
    carbs_g: number;
  };
  context: {
    meal_type: string;
  };
}

export default function NutritionPage() {
  const [mealComponents, setMealComponents] = useState<MealComponent[]>([]);

  useEffect(() => {
    const messages = JSON.parse(localStorage.getItem('messages') || '[]');
    const components: MealComponent[] = [];
    
    messages.forEach((message: any) => {
      if (message.bubbles) {
        message.bubbles
          .filter((bubble: any) => bubble.type === 'meal_component')
          .forEach((bubble: MealBubble) => {
            components.push({
              name: bubble.data.name,
              description: bubble.data.description,
              metrics: bubble.data.metrics,
              context: bubble.data.context
            });
          });
      }
    });

    setMealComponents(components);
  }, []);

  return (
    <div className="flex flex-col h-full bg-[#F2F6FC] [background-image:radial-gradient(#E2E7F3_1.5px,transparent_1.5px)] [background-size:16px_16px] p-4">
      {mealComponents.length > 0 && (
        <div className="space-y-4 mb-4">
          <Card className="p-4 bg-white">
            <span className="text-sm text-gray-500">
              {mealComponents[0].context.meal_type}
            </span>
          </Card>
          <Card className="p-4 bg-white">
            <div className="grid grid-cols-4 gap-2 text-center">
              <div className="flex flex-col items-center justify-center">
                <span className="text-2xl font-bold text-gray-900">
                  {Math.round(mealComponents.reduce((sum, comp) => sum + comp.metrics.calories, 0))}
                </span>
                <span className="text-xs text-gray-600">calories</span>
              </div>
              <div className="flex flex-col items-center justify-center">
                <span className="text-2xl font-bold text-gray-900">
                  {Math.round(mealComponents.reduce((sum, comp) => sum + comp.metrics.fat_g, 0))}g
                </span>
                <span className="text-xs text-gray-600">fat</span>
              </div>
              <div className="flex flex-col items-center justify-center">
                <span className="text-2xl font-bold text-gray-900">
                  {Math.round(mealComponents.reduce((sum, comp) => sum + comp.metrics.protein_g, 0))}g
                </span>
                <span className="text-xs text-gray-600">protein</span>
              </div>
              <div className="flex flex-col items-center justify-center">
                <span className="text-2xl font-bold text-gray-900">
                  {Math.round(mealComponents.reduce((sum, comp) => sum + comp.metrics.carbs_g, 0))}g
                </span>
                <span className="text-xs text-gray-600">carbs</span>
              </div>
            </div>
          </Card>
        </div>
      )}
      <div className="space-y-4">
        {mealComponents.map((component, index) => (
          <Card key={index} className="p-4 bg-blue-50">
            <div className="mb-2">
              <h3 className="font-semibold text-gray-900">{component.name}</h3>
              <p className="text-sm text-gray-600 mt-1">{component.description}</p>
            </div>
            <div className="grid grid-cols-4 gap-2 text-center">
              <div className="bg-white/80 rounded-lg p-2">
                <div className="font-semibold text-gray-900">{Math.round(component.metrics.calories)}</div>
                <div className="text-xs text-gray-500">cal</div>
              </div>
              <div className="bg-white/80 rounded-lg p-2">
                <div className="font-semibold text-gray-900">{Math.round(component.metrics.fat_g)}g</div>
                <div className="text-xs text-gray-500">fat</div>
              </div>
              <div className="bg-white/80 rounded-lg p-2">
                <div className="font-semibold text-gray-900">{Math.round(component.metrics.protein_g)}g</div>
                <div className="text-xs text-gray-500">protein</div>
              </div>
              <div className="bg-white/80 rounded-lg p-2">
                <div className="font-semibold text-gray-900">{Math.round(component.metrics.carbs_g)}g</div>
                <div className="text-xs text-gray-500">carbs</div>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
