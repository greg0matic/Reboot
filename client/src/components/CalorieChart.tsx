
import { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer, Tooltip } from 'recharts';
import { ChartContainer, ChartTooltip } from './ui/chart';

interface CalorieChartProps {
  startDate: Date;
}

interface ChartData {
  day: string;
  calories: number;
}

export function CalorieChart({ startDate }: CalorieChartProps) {
  const [data, setData] = useState<ChartData[]>([]);

  useEffect(() => {
    const fetchWeekData = async () => {
      const startTime = startDate.toISOString();
      const endTime = new Date(startDate.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString();
      
      const response = await fetch(`/api/nutrition/week?startTime=${startTime}&endTime=${endTime}`);
      if (response.ok) {
        const weekData = await response.json();
        const formattedData = Array.from({ length: 7 }, (_, i) => {
          const date = new Date(startDate);
          date.setDate(date.getDate() + i);
          return {
            day: date.toLocaleDateString('en-US', { weekday: 'short' }),
            calories: weekData.dailyCalories?.[i] || 0
          };
        });
        setData(formattedData);
      }
    };

    fetchWeekData();
  }, [startDate]);

  return (
    <div className="w-full h-[200px] mt-4">
      <ChartContainer 
        className="bg-white rounded-xl p-4"
        config={{
          calories: {
            theme: {
              light: "#0EA5E9",
              dark: "#38BDF8"
            }
          }
        }}
      >
        <LineChart data={data}>
          <XAxis dataKey="day" />
          <YAxis />
          <ChartTooltip />
          <Line 
            type="monotone" 
            dataKey="calories" 
            stroke="var(--color-calories)"
            strokeWidth={2}
            dot={false}
          />
        </LineChart>
      </ChartContainer>
    </div>
  );
}
