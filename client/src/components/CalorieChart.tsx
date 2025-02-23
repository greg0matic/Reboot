
import { useState, useEffect, useRef } from 'react';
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
}

export function CalorieChart({ startDate, authFetch }: CalorieChartProps) {
  const [data, setData] = useState<ChartData[]>([]);
  const [containerWidth, setContainerWidth] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const updateWidth = () => {
      if (containerRef.current) {
        setContainerWidth(containerRef.current.offsetWidth);
      }
    };

    updateWidth();
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, []);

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

  const pieMetricData = data.length > 0 ? [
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

  const pieDailyData = data.length > 0 ? [
    { 
      name: 'Breakfast', 
      value: data.reduce((sum, day) => sum + (day.mealType === 'breakfast' ? day.calories : 0), 0)
    },
    { 
      name: 'Lunch', 
      value: data.reduce((sum, day) => sum + (day.mealType === 'lunch' ? day.calories : 0), 0)
    },
    { 
      name: 'Dinner', 
      value: data.reduce((sum, day) => sum + (day.mealType === 'dinner' ? day.calories : 0), 0)
    }
  ] : [];

  return (
    <div className="flex flex-col gap-4 h-full" ref={containerRef}>
      <div className="w-full h-[25vh] shrink-0">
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
          <div className="flex flex-col h-full">
            <div className="flex-1">
              <ResponsiveContainer>
                <LineChart 
                  data={data}
                  margin={{ left: -7, right: 10, top: 20, bottom: -10 }}
                >
                  <XAxis 
                    dataKey="day" 
                    padding={{ left: 20, right: 20 }} 
                    tick={{ fill: 'white' }}
                    stroke="white"
                  />
                  <YAxis width={50} />
                  <ChartTooltip />
                  <Line 
                    type="monotone" 
                    dataKey="calories" 
                    stroke="var(--color-calories)"
                    strokeWidth={4}
                    dot={{
                      r: 10,
                      stroke: "var(--color-calories)",
                      strokeWidth: 4,
                      fill: "white"
                    }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="flex justify-between" style={{ padding: `0 ${containerWidth * 0.04}px 0 ${containerWidth * 0.13}px`, marginTop: '0.5rem', height: '20%' }}>
              {data.map((item, index) => (
                <div 
                  key={index}
                  className="w-[30px] h-[30px] rounded-full bg-gray-200 flex items-center justify-center text-gray-600 font-medium"
                >
                  {item.day[0]}
                </div>
              ))}
            </div>
          </div>
        </ChartContainer>
      </div>

      <div className="flex flex-col gap-4 flex-1">
        <div className="w-full flex-1">
          <ChartContainer 
            className="bg-white rounded-xl w-full h-full"
            config={{
              carbs: {
                theme: {
                  light: "#22C55E",
                  dark: "#4ADE80"
                }
              }
            }}
          >
            <div className="flex flex-col h-full">
              <div className="flex-1">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={data}
                    margin={{ left: -10, right: 10, top: 5, bottom: 5 }}
                  >
                    <XAxis dataKey="day" tick={{ fill: 'white' }} stroke="white" />
                    <YAxis width={50} domain={[0, 100]} />
                    <ChartTooltip />
                    <Bar 
                      dataKey="carbsPercent" 
                      fill="var(--color-carbsPercent)"
                      name="Carbs (%)"
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </ChartContainer>
        </div>

        <div className="w-full flex-1">
          <ChartContainer 
            className="bg-white rounded-xl w-full h-full"
            config={{
              protein: {
                theme: {
                  light: "#EC4899",
                  dark: "#F472B6"
                }
              }
            }}
          >
            <div className="flex flex-col h-full">
              <div className="flex-1">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={data}
                    margin={{ left: -10, right: 10, top: 5, bottom: 5 }}
                  >
                    <XAxis dataKey="day" tick={{ fill: 'white' }} stroke="white" />
                    <YAxis width={50} domain={[0, 100]} />
                    <ChartTooltip />
                    <Bar 
                      dataKey="proteinPercent" 
                      fill="var(--color-proteinPercent)"
                      name="Protein (%)"
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </ChartContainer>
        </div>

        <div className="w-full flex-1">
          <ChartContainer 
            className="bg-white rounded-xl w-full h-full"
            config={{
              fat: {
                theme: {
                  light: "#EAB308",
                  dark: "#FACC15"
                }
              }
            }}
          >
            <div className="flex flex-col h-full">
              <div className="flex-1">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={data}
                    margin={{ left: -10, right: 10, top: 5, bottom: 5 }}
                  >
                    <XAxis dataKey="day" tick={{ fill: 'white' }} stroke="white" />
                    <YAxis width={50} domain={[0, 100]} />
                    <ChartTooltip />
                    <Bar 
                      dataKey="fatPercent" 
                      fill="var(--color-fatPercent)"
                      name="Fat (%)"
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </ChartContainer>
        </div>
      </div>

      <div className="w-full aspect-[3.5/1] flex shrink-0">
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
                  data={pieMetricData}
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
                  {pieMetricData.map((entry, index) => (
                    <Cell 
                      key={`cell-${index}`}
                      fill={
                        index === 0 ? '#22C55E' :
                        index === 1 ? '#EC4899' :
                        '#EAB308'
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
                  data={pieDailyData}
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
                  {pieDailyData.map((entry, index) => (
                    <Cell 
                      key={`cell-${index}`}
                      fill={
                        index === 0 ? '#22C55E' :
                        index === 1 ? '#EC4899' :
                        '#EAB308'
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
      </div>
    </div>
  );
}
