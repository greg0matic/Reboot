import { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer, Tooltip, BarChart, Bar } from 'recharts';
import { ChartContainer, ChartTooltip } from './ui/chart';

interface CalorieChartProps {
  startDate: Date;
}

interface ChartData {
  day: string;
  calories: number;
  carbs: number;
  protein: number;
  fat: number;
  carbsPercent: number;
  proteinPercent: number;
  fatPercent: number;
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
            const dayTotals = weekData.dailyTotals?.[i] || {
              calories: 0,
              carbs_g: 0,
              protein_g: 0,
              fat_g: 0
            };

            const totalCalories = dayTotals.calories;
            const carbsCalories = dayTotals.carbs_g * 4;
            const proteinCalories = dayTotals.protein_g * 4;
            const fatCalories = dayTotals.fat_g * 9;

            return {
              day: date.toLocaleDateString('en-US', { weekday: 'short' }),
              calories: totalCalories,
              carbs: dayTotals.carbs_g,
              protein: dayTotals.protein_g,
              fat: dayTotals.fat_g,
              carbsPercent: Math.round(carbsCalories / (totalCalories || 1) * 100),
              proteinPercent: Math.round(proteinCalories / (totalCalories || 1) * 100),
              fatPercent: Math.round(fatCalories / (totalCalories || 1) * 100)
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
            carbs: {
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
            <YAxis width={50} /> {/* Removed domain={[0, 100]} */}
            <ChartTooltip />
            <Bar 
              dataKey="carbs" 
              fill="var(--color-carbsPercent)"
              name="Carbs (g)"
            />
          </BarChart>
        </ChartContainer>
      </div>

      <div className="w-full h-[200px]">
        <ChartContainer 
          className="bg-white rounded-xl pt-4 pb-4 pr-4 pl-0"
          config={{
            protein: {
              theme: {
                light: "#EC4899",
                dark: "#F472B6"
              }
            }
          }}
        >
          <BarChart
            data={data}
            margin={{ left: 0, right: 0, top: 5, bottom: 5 }}
          >
            <XAxis dataKey="day" />
            <YAxis width={50} /> {/* Removed domain={[0, 100]} */}
            <ChartTooltip />
            <Bar 
              dataKey="protein" 
              fill="var(--color-proteinPercent)"
              name="Protein (g)"
            />
          </BarChart>
        </ChartContainer>
      </div>

      <div className="w-full h-[200px]">
        <ChartContainer 
          className="bg-white rounded-xl pt-4 pb-4 pr-4 pl-0"
          config={{
            fat: {
              theme: {
                light: "#EAB308",
                dark: "#FACC15"
              }
            }
          }}
        >
          <BarChart
            data={data}
            margin={{ left: 0, right: 0, top: 5, bottom: 5 }}
          >
            <XAxis dataKey="day" />
            <YAxis width={50} /> {/* Removed domain={[0, 100]} */}
            <ChartTooltip />
            <Bar 
              dataKey="fat" 
              fill="var(--color-fatPercent)"
              name="Fat (g)"
            />
          </BarChart>
        </ChartContainer>
      </div>
    </div>
  );
}