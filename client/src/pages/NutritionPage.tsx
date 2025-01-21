
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Calendar } from '@/components/ui/calendar';
import { ScrollArea } from '@/components/ui/scroll-area';
import type { MealBubble } from '@/components/ChatInterface';
import { useEffect, useState } from 'react';
import hamburger from '../assets/hamburger.png';
import backButton from '../assets/noun-back-button-2916775.png';
import { useNavigate } from 'react-router-dom';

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

export default function NutritionPage({ mealName, setCurrentScreen }: NutritionPageProps & { setCurrentScreen?: (screen: string) => void }) {
  const [mealComponents, setMealComponents] = useState<MealComponent[]>([]);
  const [displayMealName, setDisplayMealName] = useState(mealName);
  const [showDatePicker, setShowDatePicker] = useState(false);

  const handleBack = () => {
    // Clear stored meal data
    localStorage.removeItem('messages');
    if (setCurrentScreen) {
      setCurrentScreen('meal');
    } else {
      window.history.back();
    }
  };
  const [selectedDate, setSelectedDate] = useState<Date>();
  const [savingType, setSavingType] = useState<'eaten' | 'planned'>();
  const [totals, setTotals] = useState({
    calories: 0,
    fat: 0,
    protein: 0,
    carbs: 0
  });

  useEffect(() => {
    console.log('NutritionPage received mealName:', mealName);
    setDisplayMealName(mealName);
    const messages = JSON.parse(localStorage.getItem('messages') || '[]');
    const components: MealComponent[] = [];
    let totalCalories = 0;
    let totalFat = 0;
    let totalProtein = 0;
    let totalCarbs = 0;

    messages.forEach((message: any) => {
      if (message.meal_component) {
        components.push(message.meal_component);
        totalCalories += message.meal_component.metrics.calories || 0;
        totalFat += message.meal_component.metrics.fat_g || 0;
        totalProtein += message.meal_component.metrics.protein_g || 0;
        totalCarbs += message.meal_component.metrics.carbs_g || 0;
      }
    });

    setMealComponents(components);
    setTotals({
      calories: Math.round(totalCalories),
      fat: Math.round(totalFat),
      protein: Math.round(totalProtein),
      carbs: Math.round(totalCarbs)
    });
  }, [mealName]);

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

  return (
    <ScrollArea className="h-full mobile-frame-content">
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-blue-100 bg-[radial-gradient(#e5e7eb_1px,transparent_1px)] [background-size:16px_16px] p-4 space-y-4">
        <div className="flex items-center gap-4 mb-2">
          <div className="h-12 w-12 flex items-center justify-center flex-shrink-0">
            <img
              src={backButton}
              alt="Back Button"
              className="h-10 w-10 object-contain cursor-pointer"
              onClick={handleBack}
            />
          </div>
        </div>

        <Card className="bg-white/80 backdrop-blur-sm shadow-lg p-4">
          <h2 className="text-lg font-semibold mb-2 text-gray-900">Nutritional Summary</h2>
          <div className="grid grid-cols-4 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-900">{totals.calories}</div>
              <div className="text-sm text-gray-500">calories</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-900">{totals.fat}g</div>
              <div className="text-sm text-gray-500">fat</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-900">{totals.protein}g</div>
              <div className="text-sm text-gray-500">protein</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-900">{totals.carbs}g</div>
              <div className="text-sm text-gray-500">carbs</div>
            </div>
          </div>
        </Card>

        {mealComponents.map((component, index) => (
          <Card key={index} className="bg-white/80 backdrop-blur-sm shadow-lg p-4">
            <h3 className="font-semibold mb-2 text-gray-900">{component.name}</h3>
            <p className="text-sm text-gray-500 mb-2">{component.description}</p>
            <div className="grid grid-cols-4 gap-2">
              <div className="text-center">
                <div className="text-xl font-semibold text-gray-900">{Math.round(component.metrics.calories)}</div>
                <div className="text-xs text-gray-500">calories</div>
              </div>
              <div className="text-center">
                <div className="text-xl font-semibold text-gray-900">{Math.round(component.metrics.fat_g)}g</div>
                <div className="text-xs text-gray-500">fat</div>
              </div>
              <div className="text-center">
                <div className="text-xl font-semibold text-gray-900">{Math.round(component.metrics.protein_g)}g</div>
                <div className="text-xs text-gray-500">protein</div>
              </div>
              <div className="text-center">
                <div className="text-xl font-semibold text-gray-900">{Math.round(component.metrics.carbs_g)}g</div>
                <div className="text-xs text-gray-500">carbs</div>
              </div>
            </div>
          </Card>
        ))}

        <Dialog open={showDatePicker} onOpenChange={setShowDatePicker}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Select Date</DialogTitle>
            </DialogHeader>
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={setSelectedDate}
              className="rounded-md border"
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => {
                  setSavingType('eaten');
                  handleSaveMeal();
                }}
                className="px-4 py-2 bg-blue-500 text-white rounded-md"
              >
                Save as Eaten
              </button>
              <button
                onClick={() => {
                  setSavingType('planned');
                  handleSaveMeal();
                }}
                className="px-4 py-2 bg-green-500 text-white rounded-md"
              >
                Save as Planned
              </button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </ScrollArea>
  );
}
