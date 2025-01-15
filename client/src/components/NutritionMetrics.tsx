import { FC } from 'react';

interface Metrics {
  calories: number;
  fat_g: number;
  protein_g: number;
  carbs_g: number;
}

interface NutritionMetricsProps {
  metrics: Metrics;
}

export const NutritionMetrics: FC<NutritionMetricsProps> = ({ metrics }) => {
  return (
    <div className="flex flex-col">
      <div className="grid grid-cols-4 gap-2">
        <div className="flex flex-col items-center justify-center">
          <span className="text-2xl font-bold text-gray-900">{Math.round(metrics.calories)}</span>
          <span className="text-xs text-gray-600">calories</span>
        </div>
        <div className="flex flex-col items-center justify-center">
          <span className="text-2xl font-bold text-gray-900">{Math.round(metrics.fat_g)}</span>
          <span className="text-xs text-gray-600">g fat</span>
        </div>
        <div className="flex flex-col items-center justify-center">
          <span className="text-2xl font-bold text-gray-900">{Math.round(metrics.protein_g)}</span>
          <span className="text-xs text-gray-600">g protein</span>
        </div>
        <div className="flex flex-col items-center justify-center">
          <span className="text-2xl font-bold text-gray-900">{Math.round(metrics.carbs_g)}</span>
          <span className="text-xs text-gray-600">g carbs</span>
        </div>
      </div>
    </div>
  );
};