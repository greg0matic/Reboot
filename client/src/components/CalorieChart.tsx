
import { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer, Tooltip, BarChart, Bar } from 'recharts';
import { ChartContainer, ChartTooltip } from './ui/chart';

interface CalorieChartProps {
  startDate: Date;
}

interface ChartData {
  day: string;
  calories: number;
  carbsPercent: number;
}

export function CalorieChart({ startDate }: CalorieChartProps) {
  const [data, setData] = useState<ChartData[]>([]);

  useEffect(() => {
    const fetchWeekData = async () => {
      try {
        const start = new Date(startDate);
        if (isNaN(start.getTime())) {
          console.error('Invalid start date');
          return;
        }
        start.setHours(0, 0, 0, 0);
        const startTime = start.toISOString();
        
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
            const calories = weekData.dailyCalories?.[i] || 0;
            const carbs = weekData.sum?.carbs_g || 0;
            const carbsCalories = carbs * 4; // 4 calories per gram of carbs
            const carbsPercent = calories > 0 ? (carbsCalories / calories) * 100 : 0;
            
            return {
              day: date.toLocaleDateString('en-US', { weekday: 'short' }),
              calories: calories,
              carbsPercent: Math.round(carbsPercent)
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
    <div className="flex flex-col gap-4">
      <div className="w-full h-[200px]">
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
            <YAxis width={50} />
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

      <div className="w-full h-[200px]">
        <ChartContainer 
          className="bg-white rounded-xl pt-4 pb-4 pr-4 pl-0"
          config={{
            carbsPercent: {
              theme: {
                light: "#22C55E",
                dark: "#4ADE80"
              }
            }
          }}
        >
          <BarChart
            data={data}
            margin={{ left: 0, right: 0, top: 5, bottom: 5 }}
          >
            <XAxis dataKey="day" />
            <YAxis width={50} domain={[0, 100]} />
            <ChartTooltip />
            <Bar 
              dataKey="carbsPercent" 
              fill="var(--color-carbsPercent)"
              name="Carbs %"
            />
          </BarChart>
        </ChartContainer>
      </div>
    </div>
  );
}
