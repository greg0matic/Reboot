
import React from 'react';
import { Card } from '@/components/ui/card';
import { CalorieHistory } from '@/components/CalorieHistory';

export default function StatusPage() {
  return (
    <div className="flex flex-col h-full bg-[#F2F6FC] [background-image:radial-gradient(#E2E7F3_1.5px,transparent_1.5px)] [background-size:16px_16px]">
      <div className="p-4 space-y-4">
        <Card className="p-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="text-sm text-gray-500">Current Weight</div>
              <div className="text-2xl font-bold">185 lbs</div>
            </div>
            <div>
              <div className="text-sm text-gray-500">Goal Weight</div>
              <div className="text-2xl font-bold">165 lbs</div>
            </div>
            <div>
              <div className="text-sm text-gray-500">Body Fat</div>
              <div className="text-2xl font-bold">22%</div>
            </div>
            <div>
              <div className="text-sm text-gray-500">Goal Body Fat</div>
              <div className="text-2xl font-bold">15%</div>
            </div>
          </div>
        </Card>

        <Card className="p-4">
          <div className="font-semibold mb-2">Today's Targets</div>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <div className="text-sm text-gray-500">Calories</div>
              <div className="text-xl font-bold">1,000</div>
            </div>
            <div>
              <div className="text-sm text-gray-500">Protein</div>
              <div className="text-xl font-bold">150g</div>
            </div>
            <div>
              <div className="text-sm text-gray-500">Water</div>
              <div className="text-xl font-bold">3.0L</div>
            </div>
          </div>
        </Card>

        <Card className="p-4">
          <div className="font-semibold mb-4">Weekly Progress</div>
          <CalorieHistory />
        </Card>
      </div>
    </div>
  );
}
