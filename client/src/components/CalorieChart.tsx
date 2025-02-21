import { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer, Tooltip, BarChart, Bar, PieChart, Pie, Cell, Legend } from 'recharts';
import { ChartContainer, ChartTooltip } from './ui/chart';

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
              fatPercent: Math.round(fatCalories / (totalCalories || 1) * 100),
              mealTypeCalories: weekData.mealTypeCalories[i] // Assuming API response structure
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
            config={{
              macros: {
                theme: {
                  light: "#0EA5E9",
                  dark: "#38BDF8"
                }
              }
            }}
            config={{
              macros: {
                theme: {
                  light: "#0EA5E9",
                  dark: "#38BDF8"
                }
              }
            }}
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
            config={{
              macros: {
                theme: {
                  light: "#0EA5E9",
                  dark: "#38BDF8"
                }
              }
            }}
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
            config={{
              macros: {
                theme: {
                  light: "#0EA5E9",
                  dark: "#38BDF8"
                }
              }
            }}
          >
                  {[
                    '#F97316', // Orange for breakfast
                    '#8B5CF6', // Purple for lunch  
                    '#06B6D4'  // Cyan for dinner
                  ].map((color, index) => (
                    <Cell 
                      key={`cell-${index}`}
                      fill={color}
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
      </div>
      <div className="w-full h-[25vh]">
        <ChartContainer 
          className="bg-white rounded-xl"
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

      <div className="w-full h-[25vh]">
        <ChartContainer 
          className="bg-white rounded-xl"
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
            <YAxis width={50} domain={[0, 100]} />
            <ChartTooltip />
            <Bar 
              dataKey="carbsPercent" 
              fill="var(--color-carbsPercent)"
              name="Carbs (%)"
            />
          </BarChart>
        </ChartContainer>
      </div>

      <div className="w-full h-[25vh]">
        <ChartContainer 
          className="bg-white rounded-xl"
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
            <YAxis width={50} domain={[0, 100]} />
            <ChartTooltip />
            <Bar 
              dataKey="proteinPercent" 
              fill="var(--color-proteinPercent)"
              name="Protein (%)"
            />
          </BarChart>
        </ChartContainer>
      </div>

      <div className="w-full h-[25vh]">
        <ChartContainer 
          className="bg-white rounded-xl"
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
            <YAxis width={50} domain={[0, 100]} />
            <ChartTooltip />
            <Bar 
              dataKey="fatPercent" 
              fill="var(--color-fatPercent)"
              name="Fat (%)"
            />
          </BarChart>
        </ChartContainer>
      </div>
    </div>
  );
}