import { FC } from 'react';

interface NutritionMetricsProps {
  metrics: {
    calories: number;
    fat_g: number;
    protein_g: number;
    carbs_g: number;
  };
}

export const NutritionMetrics: FC<NutritionMetricsProps> = ({ metrics }) => {
  return (
    <div className="flex justify-between items-center w-full max-w-md mx-auto py-4 text-center">
      <div className="flex-1">
        <div className="text-2xl font-bold">{metrics.calories}</div>
        <div className="text-sm text-gray-500">calories</div>
      </div>
      <div className="flex-1">
        <div className="text-2xl font-bold">{metrics.fat_g}</div>
        <div className="text-sm text-gray-500">g fat</div>
      </div>
      <div className="flex-1">
        <div className="text-2xl font-bold">{metrics.protein_g}</div>
        <div className="text-sm text-gray-500">g protein</div>
      </div>
      <div className="flex-1">
        <div className="text-2xl font-bold">{metrics.carbs_g}</div>
        <div className="text-sm text-gray-500">g carbs</div>
      </div>
    </div>
  );
};

export const parseNutritionPayload = (message: string) => {
  try {
    // Look for JSON payload in the message
    const jsonMatch = message.match(/```json\n([\s\S]*?)\n```/);
    if (jsonMatch) {
      const jsonData = JSON.parse(jsonMatch[1]);
      if (jsonData.type === 'meal_component' && jsonData.data?.metrics) {
        return jsonData.data.metrics;
      }
    }
    return null;
  } catch (e) {
    console.error('Error parsing nutrition payload:', e);
    return null;
  }
};
