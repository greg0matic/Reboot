
import React, { useState } from 'react';
import { Card } from './card';
import { Button } from './button';
import { Input } from './input';
import { ChevronDown, ChevronUp, Circle } from 'lucide-react';

interface WeightCardProps {
  isOpen: boolean;
  onToggle: () => void;
  authFetch: (url: string, options?: any) => Promise<Response>;
}

export function WeightCard({ isOpen, onToggle, authFetch }: WeightCardProps) {
  const [weight, setWeight] = useState<string>('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const response = await authFetch('/api/tracking/weight', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          weight: parseFloat(weight),
          timestamp: new Date().toISOString(),
        }),
      });

      if (response.ok) {
        setWeight('');
      }
    } catch (error) {
      console.error('Error logging weight:', error);
    }
  };

  return (
    <Card className="relative overflow-hidden h-[48px]">
      <div
        className="flex items-center justify-between p-3 cursor-pointer h-full"
        onClick={onToggle}
      >
        <div className="flex items-center gap-2">
          <Circle className="h-5 w-5 text-gray-400" />
          <h3 className="text-[14px] font-semibold">Weight</h3>
        </div>
        {isOpen ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
      </div>
      
      {isOpen && (
        <div className="p-4 pt-0">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex space-x-2">
              <Input
                type="number"
                step="0.1"
                placeholder="Enter weight"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                className="flex-1"
              />
              <Button type="submit" disabled={!weight}>
                Log
              </Button>
            </div>
          </form>
        </div>
      )}
    </Card>
  );
}
