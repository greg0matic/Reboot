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
      <div className="grid grid-cols-4 gap-2 text-center">
        <div className="bg-blue_component rounded-lg p-2">
          <div className="font-semibold text-gray-900">{Math.round(metrics.calories)}</div>
          <div className="text-xs text-gray-500">cal</div>
        </div>
        <div className="bg-blue_component rounded-lg p-2">
          <div className="font-semibold text-gray-900">{Math.round(metrics.fat_g)}g</div>
          <div className="text-xs text-gray-500">fat</div>
        </div>
        <div className="bg-blue_component rounded-lg p-2">
          <div className="font-semibold text-gray-900">{Math.round(metrics.protein_g)}g</div>
          <div className="text-xs text-gray-500">protein</div>
        </div>
        <div className="bg-blue_component rounded-lg p-2">
          <div className="font-semibold text-gray-900">{Math.round(metrics.carbs_g)}g</div>
          <div className="text-xs text-gray-500">carbs</div>
        </div>
      </div>
    </div>
  );
};