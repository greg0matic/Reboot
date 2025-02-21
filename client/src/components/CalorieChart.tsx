import { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer, Tooltip, PieChart, Pie, Cell, Legend, BarChart, Bar } from 'recharts';
import { ChartContainer } from './ui/chart';

interface CalorieChartProps {
  startDate: Date;
  authFetch: any;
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
  mealTypeCalories?: { breakfast: number; lunch: number; dinner: number };
}

export function CalorieChart({ startDate, authFetch }: CalorieChartProps) {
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

        const response = await authFetch(`/api/nutrition/week?startTime=${startTime}&endTime=${endTime}`);
        if (response.ok) {
          const weekData = await response.json();
          const formattedData = Array.from({ length: 7 }, (_, i) => {
            const date = new Date(startDate);
            date.setDate(date.getDate() + i);
            const dayTotals = weekData.dailyTotals?.[i] || {
              calories: 0,
              carbs_g: 0,
              protein_g: 0,
              fat_g: 0,
              mealTypeCalories: { breakfast: 0, lunch: 0, dinner: 0 }
            };
            return {
              day: date.toLocaleDateString('en-US', { weekday: 'short' }),
              calories: Math.round(dayTotals.calories),
              carbs: Math.round(dayTotals.carbs_g),
              protein: Math.round(dayTotals.protein_g),
              fat: Math.round(dayTotals.fat_g),
              mealTypeCalories: dayTotals.mealTypeCalories
            };
          });
          setData(formattedData);
        }
      } catch (error) {
        console.error('Error fetching week data:', error);
      }
    };
    fetchWeekData();
  }, [startDate, authFetch]);

  const pieChartData = data.length > 0 ? [
    { 
      name: 'Carbs', 
      value: data.reduce((sum, day) => sum + day.carbs * 4, 0) / 
             data.reduce((sum, day) => sum + day.calories, 0) * 100 
    },
    { 
      name: 'Protein', 
      value: data.reduce((sum, day) => sum + day.protein * 4, 0) / 
             data.reduce((sum, day) => sum + day.calories, 0) * 100 
    },
    { 
      name: 'Fat', 
      value: data.reduce((sum, day) => sum + day.fat * 9, 0) / 
             data.reduce((sum, day) => sum + day.calories, 0) * 100 
    }
  ].map(item => ({ ...item, value: Math.round(item.value) })) : [];

  const mealTypePieChartData = data.length > 0 ? [
    {
      name: 'Breakfast',
      value: Math.round(data.reduce((sum, day) => 
        sum + (day.mealTypeCalories?.breakfast || 0), 0) / 
        data.reduce((sum, day) => sum + day.calories, 0) * 100)
    },
    {
      name: 'Lunch',
      value: Math.round(data.reduce((sum, day) => 
        sum + (day.mealTypeCalories?.lunch || 0), 0) / 
        data.reduce((sum, day) => sum + day.calories, 0) * 100)
    },
    {
      name: 'Dinner',
      value: Math.round(data.reduce((sum, day) => 
        sum + (day.mealTypeCalories?.dinner || 0), 0) / 
        data.reduce((sum, day) => sum + day.calories, 0) * 100)
    }
  ] : [];

  return (
    <div className="flex flex-col gap-4">
      <div className="w-full aspect-[3.5/1] flex">
        <div className="w-1/2">
          <ChartContainer 
            className="bg-white rounded-lg h-full pie-chart-container"
            config={{}}
          >
            <ResponsiveContainer>
              <PieChart>
                <Pie
                  data={pieChartData}
                  cx="50%"
                  cy="50%"
                  outerRadius="100%"
                  dataKey="value"
                  startAngle={90}
                  endAngle={450}
                  labelLine={false}
                  label={({ cx, cy, midAngle, innerRadius, outerRadius, percent }) => {
                    const RADIAN = Math.PI / 180;
                    const radius = innerRadius + (outerRadius - innerRadius) * 0.6;
                    const x = cx + radius * Math.cos(-midAngle * RADIAN);
                    const y = cy + radius * Math.sin(-midAngle * RADIAN);
                    return (
                      <text
                        x={x}
                        y={y}
                        fill="white"
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontSize="16"
                        fontWeight="600"
                      >
                        {`${(percent * 100).toFixed(0)}%`}
                      </text>
                    );
                  }}
                >
                  {pieChartData.map((entry, index) => (
                    <Cell 
                      key={`cell-${index}`}
                      fill={
                        index === 0 ? '#22C55E' :  // Green for carbs
                        index === 1 ? '#EC4899' :  // Pink for protein
                        '#EAB308'                  // Gold for fat
                      }
                      stroke="#FFFFFF"
                      strokeWidth={2}
                    />
                  ))}
                </Pie>
                <Tooltip />
                <Legend layout="vertical" align="right" verticalAlign="middle" wrapperStyle={{ right: 0 }} />
              </PieChart>
            </ResponsiveContainer>
          </ChartContainer>
        </div>
        <div className="w-1/2">
          <ChartContainer 
            className="bg-white rounded-lg h-full pie-chart-container"
            config={{}}
          >
            <ResponsiveContainer>
              <PieChart>
                <Pie
                  data={mealTypePieChartData}
                  cx="50%"
                  cy="50%"
                  outerRadius="100%"
                  dataKey="value"
                  startAngle={90}
                  endAngle={450}
                  labelLine={false}
                  label={({ cx, cy, midAngle, innerRadius, outerRadius, percent }) => {
                    const RADIAN = Math.PI / 180;
                    const radius = innerRadius + (outerRadius - innerRadius) * 0.6;
                    const x = cx + radius * Math.cos(-midAngle * RADIAN);
                    const y = cy + radius * Math.sin(-midAngle * RADIAN);
                    return (
                      <text
                        x={x}
                        y={y}
                        fill="white"
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontSize="16"
                        fontWeight="600"
                      >
                        {`${(percent * 100).toFixed(0)}%`}
                      </text>
                    );
                  }}
                >
                  {mealTypePieChartData.map((entry, index) => (
                    <Cell 
                      key={`cell-${index}`}
                      fill={
                        index === 0 ? '#F97316' :  // Orange for breakfast
                        index === 1 ? '#8B5CF6' :  // Purple for lunch
                        '#22C55E'                  // Green for dinner
                      }
                      stroke="#FFFFFF"
                      strokeWidth={2}
                    />
                  ))}
                </Pie>
                <Tooltip />
                <Legend layout="vertical" align="right" verticalAlign="middle" />
              </PieChart>
            </ResponsiveContainer>
          </ChartContainer>
        </div>
      </div>
      <div className="w-full h-[25vh]">
        <ChartContainer 
            className="bg-white rounded-xl"
            config={{
              calories: { color: '#0EA5E9' },
              carbs: { color: '#22C55E' },
              protein: { color: '#8B5CF6' },
              fat: { color: '#F97316' }
            }}
          >
            <ResponsiveContainer>
              <LineChart 
                data={data}
                margin={{ left: 0, right: 0, top: 5, bottom: 5 }}
              >
                <XAxis dataKey="day" />
                <YAxis width={50} />
                <Tooltip />
                <Line 
                  type="monotone" 
                  dataKey="calories" 
                  stroke="#0EA5E9"
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </ChartContainer>
        </div>
        <div className="grid grid-cols-3 gap-4 h-[25vh]">
          <ChartContainer 
            className="bg-white rounded-xl"
            config={{
              carbs: { color: '#22C55E' },
              protein: { color: '#8B5CF6' },
              fat: { color: '#F97316' }
            }}
          >
            <ResponsiveContainer>
              <BarChart data={data}>
                <XAxis dataKey="day" />
                <YAxis width={50} />
                <Tooltip />
                <Bar dataKey="carbs" fill="#22C55E" />
                <Bar dataKey="protein" fill="#8B5CF6" />
                <Bar dataKey="fat" fill="#F97316" />
              </BarChart>
            </ResponsiveContainer>
          </ChartContainer>
          <ChartContainer 
            className="bg-white rounded-xl"
            config={{
              carbs: { color: '#22C55E' },
              protein: { color: '#8B5CF6' },
              fat: { color: '#F97316' }
            }}
          >
            <ResponsiveContainer>
              <BarChart data={data}>
                <XAxis dataKey="day" />
                <YAxis width={50} />
                <Tooltip />
                <Bar dataKey="carbsPercent" fill="#22C55E" />
                <Bar dataKey="proteinPercent" fill="#8B5CF6" />
                <Bar dataKey="fatPercent" fill="#F97316" />
              </BarChart>
            </ResponsiveContainer>
          </ChartContainer>
          <ChartContainer 
            className="bg-white rounded-xl"
            config={{
              calories: { color: '#0EA5E9' }
            }}
          >
            <ResponsiveContainer>
              <BarChart data={data}>
                <XAxis dataKey="day" />
                <YAxis width={50} />
                <Tooltip />
                <Bar dataKey="calories" fill="#0EA5E9" />
              </BarChart>
            </ResponsiveContainer>
          </ChartContainer>
        </div>
      </div>
  );
}