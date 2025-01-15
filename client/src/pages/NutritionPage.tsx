
import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Calendar } from '@/components/ui/calendar';
import { ScrollArea } from '@/components/ui/scroll-area';
import hamburger from '../assets/hamburger.png';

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
      if (message.meal_metrics?.data) {
        components.push(message.meal_metrics.data);
        totalCalories += message.meal_metrics.data.metrics.calories || 0;
        totalFat += message.meal_metrics.data.metrics.fat_g || 0;
        totalProtein += message.meal_metrics.data.metrics.protein_g || 0;
        totalCarbs += message.meal_metrics.data.metrics.carbs_g || 0;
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
    }
  };

  return (
    <ScrollArea className="h-full bg-background">
      <div className="p-4 space-y-4">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-4">
            <img src={hamburger} alt="Meal" className="w-16 h-16 rounded-lg object-cover" />
            <h1 className="text-2xl font-bold text-foreground">{displayMealName || 'Meal Details'}</h1>
          </div>
        </div>

        <Card className="p-4 bg-card text-card-foreground">
          <h2 className="text-lg font-semibold mb-2">Nutritional Summary</h2>
          <div className="grid grid-cols-4 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold">{totals.calories}</div>
              <div className="text-sm text-muted-foreground">calories</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold">{totals.fat}g</div>
              <div className="text-sm text-muted-foreground">fat</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold">{totals.protein}g</div>
              <div className="text-sm text-muted-foreground">protein</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold">{totals.carbs}g</div>
              <div className="text-sm text-muted-foreground">carbs</div>
            </div>
          </div>
        </Card>

        {mealComponents.map((component, index) => (
          <Card key={index} className="p-4 bg-card text-card-foreground">
            <h3 className="font-semibold mb-2">{component.name}</h3>
            <p className="text-sm text-muted-foreground mb-2">{component.description}</p>
            <div className="grid grid-cols-4 gap-2">
              <div className="text-center">
                <div className="text-xl font-semibold">{Math.round(component.metrics.calories)}</div>
                <div className="text-xs text-muted-foreground">calories</div>
              </div>
              <div className="text-center">
                <div className="text-xl font-semibold">{Math.round(component.metrics.fat_g)}g</div>
                <div className="text-xs text-muted-foreground">fat</div>
              </div>
              <div className="text-center">
                <div className="text-xl font-semibold">{Math.round(component.metrics.protein_g)}g</div>
                <div className="text-xs text-muted-foreground">protein</div>
              </div>
              <div className="text-center">
                <div className="text-xl font-semibold">{Math.round(component.metrics.carbs_g)}g</div>
                <div className="text-xs text-muted-foreground">carbs</div>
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
