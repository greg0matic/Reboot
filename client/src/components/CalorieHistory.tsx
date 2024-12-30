
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine, ResponsiveContainer } from 'recharts';
import { Button } from './ui/button';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';

interface CalorieData {
  day: string;
  date: string;
  calories: number;
  target: number;
}

const generateWeekData = (startDate: Date): CalorieData[] => {
  const days = ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
  return days.map((day, index) => {
    const date = new Date(startDate);
    date.setDate(date.getDate() + index);
    return {
      day,
      date: date.toISOString().split('T')[0],
      calories: Math.floor(Math.random() * 500) + 1700, // Mock data
      target: 2000
    };
  });
};

const getStartOfWeek = (date: Date): Date => {
  const day = date.getDay();
  const diff = (day + 1) % 7; // Make Saturday the first day
  return new Date(date.setDate(date.getDate() - diff));
};

export function CalorieHistory() {
  const [currentWeekStart, setCurrentWeekStart] = useState(getStartOfWeek(new Date()));
  const data = generateWeekData(currentWeekStart);

  const navigateWeek = (direction: 'prev' | 'next') => {
    const newDate = new Date(currentWeekStart);
    newDate.setDate(newDate.getDate() + (direction === 'next' ? 7 : -7));
    setCurrentWeekStart(newDate);
  };

  return (
    <div className="w-full h-[400px] bg-white rounded-lg p-4">
      <div className="flex justify-between items-center mb-4">
        <Button variant="outline" size="icon" onClick={() => navigateWeek('prev')}>
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <h2 className="text-lg font-semibold">
          Week of {currentWeekStart.toLocaleDateString()}
        </h2>
        <Button variant="outline" size="icon" onClick={() => navigateWeek('next')}>
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 20, right: 20, left: 0, bottom: 20 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="day" />
          <YAxis domain={[0, 'dataMax + 500']} />
          <Tooltip />
          <Bar dataKey="calories" fill="#8884d8" />
          <ReferenceLine y={2000} stroke="#ff0000" strokeDasharray="3 3" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
