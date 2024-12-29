import { Card } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Calendar } from '@/components/ui/calendar';
import type { MealBubble } from '@/components/ChatInterface';
import { useEffect, useState } from 'react';
import hamburger from '../assets/hamburger.png'; // Using PNG format

interface NutritionPageProps {
  mealName: string;
}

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

export default function NutritionPage({ mealName }: NutritionPageProps) {
  const [mealComponents, setMealComponents] = useState<MealComponent[]>([]);
  const [displayMealName, setDisplayMealName] = useState(mealName);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date>();
  const [savingType, setSavingType] = useState<'eaten' | 'planned'>();

  const handleSaveMeal = async () => {
    if (!selectedDate || !savingType) return;
    
    try {
      const mealType = mealComponents[0]?.context?.meal_type || 'unknown';
      const mealData = {
        name: displayMealName,
        meal_type: mealType,
        type: savingType,
        date: selectedDate.toISOString(),
        components: mealComponents
      };
      
      const response = await fetch('/api/meals', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(mealData)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to save meal');
      }

      const result = await response.json();
      console.log('Meal saved successfully:', result);
      setShowDatePicker(false);
      setSelectedDate(undefined);
      setSavingType(undefined);
    } catch (error: any) {
      console.error('Error saving meal:', error);
      alert(error.message || 'Failed to save meal');
    } finally {
      setShowDatePicker(false);
    }
  };
  const [totals, setTotals] = useState({
    calories: 0,
    fat: 0,
    protein: 0,
    carbs: 0
  });

  useEffect(() => {
    // Set meal name from props
    console.log('NutritionPage received mealName:', mealName);
    setDisplayMealName(mealName);
    const messages = JSON.parse(localStorage.getItem('messages') || '[]');
    const components: MealComponent[] = [];
    let totalCalories = 0;
    let totalFat = 0;
    let totalProtein = 0;
    let totalCarbs = 0;
    
    messages.forEach((message: any) => {
      if (message.bubbles) {
        message.bubbles
          .filter((bubble: any) => bubble.type === 'meal_component')
          .forEach((bubble: MealBubble) => {
            const component = {
              name: bubble.data.name,
              description: bubble.data.description,
              metrics: bubble.data.metrics,
              context: bubble.data.context
            };
            components.push(component);
            totalCalories += Math.round(component.metrics.calories);
            totalFat += Math.round(component.metrics.fat_g);
            totalProtein += Math.round(component.metrics.protein_g);
            totalCarbs += Math.round(component.metrics.carbs_g);
          });
      }
    });

    setMealComponents(components);
    setTotals({
      calories: totalCalories,
      fat: totalFat,
      protein: totalProtein,
      carbs: totalCarbs
    });
  }, [mealName]);

  return (
    <div className="flex flex-col min-h-[calc(100vh-env(safe-area-inset-top)-env(safe-area-inset-bottom))] bg-[#F2F6FC] [background-image:radial-gradient(#E2E7F3_1.5px,transparent_1.5px)] [background-size:16px_16px] pt-8 px-4 pb-20">
      <Card className="p-2 mb-1 bg-white border-0 relative">
        <img 
          src={hamburger}
          alt="Hamburger"
          className="absolute top-2 right-2 w-24 h-24 object-cover rounded-lg"
        />
        <div className="font-semibold text-gray-900 mb-1 text-xl">
          {displayMealName || 'No meal name'}
        </div>
        <div className="text-base text-gray-600">
          {mealComponents[0]?.context.meal_type || 'No meal type'}
        </div>
      </Card>
      <Card className="p-2 mb-1 bg-white border-0">
        <h3 className="font-semibold text-gray-900 mb-2">Total</h3>
        <div className="grid grid-cols-4 gap-1 text-center">
          <div className="bg-blue-50 rounded-lg p-1">
            <div className="font-semibold text-gray-900">{totals.calories}</div>
            <div className="text-xs text-gray-500">calories</div>
          </div>
          <div className="bg-blue-50 rounded-lg p-1">
            <div className="font-semibold text-gray-900">{totals.fat}g</div>
            <div className="text-xs text-gray-500">fat</div>
          </div>
          <div className="bg-blue-50 rounded-lg p-1">
            <div className="font-semibold text-gray-900">{totals.protein}g</div>
            <div className="text-xs text-gray-500">protein</div>
          </div>
          <div className="bg-blue-50 rounded-lg p-1">
            <div className="font-semibold text-gray-900">{totals.carbs}g</div>
            <div className="text-xs text-gray-500">carbs</div>
          </div>
        </div>
      </Card>
      <div className="space-y-1">
        {mealComponents.map((component, index) => (
          <Card key={index} className="p-1.5 bg-blue-50 border-0">
            <div className="mb-1">
              <div className="flex justify-between items-center mb-0.5">
                <h3 className="font-semibold text-gray-900">{component.name}</h3>
                <p className="text-sm text-gray-600">{component.description}</p>
              </div>
            </div>
            <div className="grid grid-cols-4 gap-1 text-center">
              <div className="bg-white/80 rounded-lg p-1">
                <div className="font-semibold text-gray-900">{Math.round(component.metrics.calories)}</div>
                <div className="text-xs text-gray-500">cal</div>
              </div>
              <div className="bg-white/80 rounded-lg p-1">
                <div className="font-semibold text-gray-900">{Math.round(component.metrics.fat_g)}g</div>
                <div className="text-xs text-gray-500">fat</div>
              </div>
              <div className="bg-white/80 rounded-lg p-1">
                <div className="font-semibold text-gray-900">{Math.round(component.metrics.protein_g)}g</div>
                <div className="text-xs text-gray-500">protein</div>
              </div>
              <div className="bg-white/80 rounded-lg p-1">
                <div className="font-semibold text-gray-900">{Math.round(component.metrics.carbs_g)}g</div>
                <div className="text-xs text-gray-500">carbs</div>
              </div>
            </div>
          </Card>
        ))}
      </div>
      <div className="sticky bottom-0 bg-[#F2F6FC] px-4 py-3 mt-auto">
        <div className="flex justify-center gap-2">
          <button 
            onClick={() => {
              setSavingType('eaten');
              setShowDatePicker(true);
            }}
            className="flex-1 flex items-center justify-center gap-3 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg text-lg"
          >
            Eaten
          </button>
          <button 
            onClick={() => {
              setSavingType('planned');
              setShowDatePicker(true);
            }}
            className="flex-1 flex items-center justify-center gap-3 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg text-lg"
          >
            Planned
          </button>
          <button 
            onClick={async () => {
              try {
                const mealType = mealComponents[0]?.context?.meal_type || 'unknown';
                const mealData = {
                  name: displayMealName,
                  meal_type: mealType,
                  type: 'saved',
                  components: mealComponents
                };
                
                const response = await fetch('/api/meals', {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                  },
                  body: JSON.stringify(mealData)
                });

                if (!response.ok) {
                  const errorData = await response.json();
                  throw new Error(errorData.message || 'Failed to save meal');
                }

                const result = await response.json();
                console.log('Meal saved successfully:', result);
              } catch (error: any) {
                console.error('Error saving meal:', error);
                alert(error.message || 'Failed to save meal');
              }
            }}
            className="flex-1 flex items-center justify-center gap-3 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg text-lg"
          >
            Save
          </button>

          <Dialog 
            open={showDatePicker} 
            onOpenChange={(open) => {
              if (!open) {
                setShowDatePicker(false);
                setSelectedDate(undefined);
                setSavingType(undefined);
              }
            }}
          >
            <DialogContent className="fixed top-1/2 left-1/2 transform -translate-x-[calc(50%+95px)] -translate-y-[calc(50%+150px)] w-[328px] max-h-[90vh] overflow-y-auto bg-white rounded-lg shadow-lg">
              <DialogHeader>
                <DialogTitle className="text-lg">Select Date for {savingType === 'eaten' ? 'Eaten' : 'Planned'} Meal</DialogTitle>
              </DialogHeader>
              <div className="py-4">
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={(date) => {
                    setSelectedDate(date);
                    if (date) {
                      handleSaveMeal();
                    }
                  }}
                  className="rounded-md border mx-auto text-black [&_.day-selected]:text-white [&_.day-today]:text-black"
                />
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>
    </div>
  );
}