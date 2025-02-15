import { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer, Tooltip, BarChart, Bar, PieChart, Pie, Cell } from 'recharts';
import { ChartContainer, ChartTooltip } from './ui/chart';

interface CalorieChartProps {
  startDate: Date;
}

interface ChartData {
  day: string;
  calories: number;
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
            
            // Get all daily totals regardless of meal type
            const dayTotals = weekData.dailyTotals?.[i] || {
              calories: 0,
              carbs_g: 0,
              protein_g: 0,
              fat_g: 0
            };

            // Calculate total calories and macros
            const carbsCalories = (dayTotals.carbs_g || 0) * 4;
            const proteinCalories = (dayTotals.protein_g || 0) * 4;
            const fatCalories = (dayTotals.fat_g || 0) * 9;
            const totalCalories = dayTotals.calories || carbsCalories + proteinCalories + fatCalories;
            const totalMacroCalories = carbsCalories + proteinCalories + fatCalories;

            return {
              day: date.toLocaleDateString('en-US', { weekday: 'short' }),
              calories: totalCalories,
              carbsPercent: totalMacroCalories ? Math.round((carbsCalories / totalMacroCalories) * 100) : 0,
              proteinPercent: totalMacroCalories ? Math.round((proteinCalories / totalMacroCalories) * 100) : 0,
              fatPercent: totalMacroCalories ? Math.round((fatCalories / totalMacroCalories) * 100) : 0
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

  const COLORS = ['#22C55E', '#EC4899', '#EAB308'];
  
  const renderMacrosPieChart = (data: ChartData[]) => {
    if (!data?.length) return null;

    // Calculate weekly totals for each macro
    const weekTotals = data.reduce((acc, day) => {
      acc.carbs += (day.carbsPercent || 0);
      acc.protein += (day.proteinPercent || 0);
      acc.fat += (day.fatPercent || 0);
      return acc;
    }, { carbs: 0, protein: 0, fat: 0 });

    // Calculate averages
    const dataLength = data.length || 1; // Prevent division by zero
    const macroData = [
      { name: 'Carbs', value: Math.round(weekTotals.carbs / dataLength) },
      { name: 'Protein', value: Math.round(weekTotals.protein / dataLength) },
      { name: 'Fat', value: Math.round(weekTotals.fat / dataLength) }
    ].filter(item => item.value > 0);

    if (!macroData.length) return null;

    const RADIAN = Math.PI / 180;
    const renderCustomizedLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, value, name }: any) => {
      const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
      const x = cx + radius * Math.cos(-midAngle * RADIAN);
      const y = cy + radius * Math.sin(-midAngle * RADIAN);
      return (
        <text x={x} y={y} fill="white" textAnchor="middle" dominantBaseline="central">
          {`${name} ${value}%`}
        </text>
      );
    };
    
    return (
      <ResponsiveContainer width="100%" height="100%">
        <PieChart margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
          <Pie
            data={macroData}
            cx="50%"
            cy="50%"
            labelLine={false}
            label={renderCustomizedLabel}
            outerRadius={60}
            fill="#8884d8"
            dataKey="value"
          >
            {
              macroData.map((entry, index) => (
                <Cell 
                  key={`cell-${index}`} 
                  fill={COLORS[index % COLORS.length]}
                />
              ))
            }
          </Pie>
        </PieChart>
      </ResponsiveContainer>
    );
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="w-full h-[200px]">
          <ChartContainer 
            className="bg-white rounded-xl pt-4 pb-4 pr-4 pl-0"
            config={{
              macros: {
                theme: {
                  light: "#000000",
                  dark: "#FFFFFF"
                }
              }
            }}
          >
            {renderMacrosPieChart(data)}
          </ChartContainer>
        </div>
      </div>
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

      <div className="w-full h-[200px]">
        <ChartContainer 
          className="bg-white rounded-xl pt-4 pb-4 pr-4 pl-0"
          config={{
            proteinPercent: {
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
            <YAxis width={50} domain={[0, 100]} />
            <ChartTooltip />
            <Bar 
              dataKey="proteinPercent" 
              fill="var(--color-proteinPercent)"
              name="Protein %"
            />
          </BarChart>
        </ChartContainer>
      </div>

      <div className="w-full h-[200px]">
        <ChartContainer 
          className="bg-white rounded-xl pt-4 pb-4 pr-4 pl-0"
          config={{
            fatPercent: {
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
            <YAxis width={50} domain={[0, 100]} />
            <ChartTooltip />
            <Bar 
              dataKey="fatPercent" 
              fill="var(--color-fatPercent)"
              name="Fat %"
            />
          </BarChart>
        </ChartContainer>
      </div>
    </div>
  );
}