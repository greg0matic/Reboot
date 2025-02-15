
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
      try {
        // Ensure valid date and set to beginning of day
        const start = new Date(startDate);
        if (isNaN(start.getTime())) {
          console.error('Invalid start date');
          return;
        }
        start.setHours(0, 0, 0, 0);
        const startTime = start.toISOString();
        
        // Calculate end date as 7 days later
        const end = new Date(start);
        end.setDate(end.getDate() + 7);
        end.setHours(23, 59, 59, 999);
        const endTime = end.toISOString();
      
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
    } catch (error) {
      console.error('Error fetching week data:', error);
      setData([]);
    }
  };

    fetchWeekData();
  }, [startDate]);

  return (
    <div className="w-full h-[200px] mt-4">
      <ChartContainer 
        className="bg-white rounded-xl pt-4 pb-4 pr-4 pl-0"
        config={{
          calories: {
            theme: {
              light: "#0EA5E9",
              dark: "#38BDF8"
            }
          }
        }}
      >
        <LineChart 
          data={data}
          margin={{ left: 0, right: 0, top: 5, bottom: 5 }}
        >
          <XAxis dataKey="day" />
          <YAxis width={40} />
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
