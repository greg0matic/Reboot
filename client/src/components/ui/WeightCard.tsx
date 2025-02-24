
import React, { useState } from 'react';
import { Card } from './card';
import { Button } from './button';
import { Input } from './input';
import { ChevronDown, ChevronUp } from 'lucide-react';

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
    <Card className="relative overflow-hidden">
      <div
        className="flex items-center justify-between p-4 cursor-pointer"
        onClick={onToggle}
      >
        <h3 className="text-lg font-semibold">Weight</h3>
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
