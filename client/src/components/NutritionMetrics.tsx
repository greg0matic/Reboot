import { FC, useState } from 'react';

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
    <div className="flex justify-between items-center max-w-md my-4 px-4">
      <div className="text-center">
        <div className="text-2xl font-semibold">{metrics.calories}</div>
        <div className="text-sm text-gray-500">calories</div>
      </div>
      <div className="text-center">
        <div className="text-2xl font-semibold">{metrics.fat_g}</div>
        <div className="text-sm text-gray-500">g fat</div>
      </div>
      <div className="text-center">
        <div className="text-2xl font-semibold">{metrics.protein_g}</div>
        <div className="text-sm text-gray-500">g protein</div>
      </div>
      <div className="text-center">
        <div className="text-2xl font-semibold">{metrics.carbs_g}</div>
        <div className="text-sm text-gray-500">g carbs</div>
      </div>
    </div>
  );
};
