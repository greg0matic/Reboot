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
    <div className="flex flex-col h-full gap-1 flex-1 min-h-0" ref={containerRef}>
      <div className="flex justify-between mb-0">
        <div className="flex gap-2">
          <div className="bg-blue_component backdrop-blur-sm rounded-lg px-3 py-2 text-black font-medium">
            Day
          </div>
          <div className="bg-gray-200 backdrop-blur-sm rounded-lg px-3 py-2 text-gray-700 font-medium">
            Week
          </div>
        </div>
        <div className="flex gap-2">
          <div className="bg-blue_component backdrop-blur-sm rounded-lg px-3 py-2 text-black font-medium">
            Calories
          </div>
          <div className="bg-gray-200 backdrop-blur-sm rounded-lg px-3 py-2 text-gray-700 font-medium">
            Weight
          </div>
        </div>
      </div>
      <div className="w-full h-[24vh] shrink-0">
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
                margin={{ left: -7, right: 10, top: 15, bottom: -10 }}
              >
                <XAxis dataKey="day" padding={{ left: 20, right: 20 }} tick={<text style={{ fill: 'white' }} />} stroke="white" />
                <YAxis 
                  width={50} 
                  axisLine={{ stroke: 'white' }}
                  tickLine={{ stroke: 'white' }}
                  ticks={[0, 250, 500, 750, 1000, 1250, 1500, 1750, 2000]}
                />
                <ChartTooltip />
                <Line 
                  type="monotone" 
                  dataKey="calories" 
                  stroke="#E5E7EB"
                  strokeWidth={4}
                  dot={{
                    r: 10,
                    stroke: "#0F9ED5",
                    strokeWidth: 4,
                    fill: "white"
                  }}
                />
              </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="flex justify-between" style={{ padding: `0 ${containerWidth * 0.04}px 0 ${containerWidth * 0.13}px`, marginTop: '0rem', height: '20%' }}>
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

      <div className="w-full flex-1 flex flex-col gap-1" style={{height: '36vh'}}>
        <div className="w-full" style={{height: '12vh'}}>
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
                margin={{ left: -10, right: 10, top: 15, bottom: -15 }}
              >
                <XAxis dataKey="day" tick={<text style={{ fill: 'white' }} />} stroke="white" />
                <YAxis width={50} domain={[0, 100]} />
                <ChartTooltip />
                <Bar 
                  dataKey="carbsPercent" 
                  fill="#A4A4A4"
                  name="Carbs (%)"
                />
              </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </ChartContainer>
        </div>
        <div className="w-full" style={{height: '12vh'}}>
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
                margin={{ left: -10, right: 10, top: 15, bottom: -15 }}
              >
                <XAxis dataKey="day" tick={<text style={{ fill: 'white' }} />} stroke="white" />
                <YAxis width={50} domain={[0, 100]} />
                <ChartTooltip />
                <Bar 
                  dataKey="proteinPercent" 
                  fill="#22C55E"
                  name="Protein (%)"
                />
              </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </ChartContainer>
        </div>
        <div className="w-full" style={{height: '12vh'}}>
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
                margin={{ left: -10, right: 10, top: 15, bottom: -15 }}
              >
                <XAxis dataKey="day" tick={<text style={{ fill: 'white' }} />} stroke="white" />
                <YAxis width={50} domain={[0, 100]} />
                <ChartTooltip />
                <Bar 
                  dataKey="fatPercent" 
                  fill="#F3AE99"
                  name="Fat (%)"
                />
              </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </ChartContainer>
        </div>
      </div>

      <div className="w-full" style={{height: '25vh'}}>
        <ChartContainer 
          className="bg-white rounded-lg h-[95%] pie-chart-container"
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
                cx="30%"
                cy="50%"
                outerRadius="90%"
                dataKey="value"
                startAngle={90}
                endAngle={450}
                labelLine={false}
                label={({ cx, cy, midAngle, innerRadius, outerRadius, percent }) => {
                const RADIAN = Math.PI / 180;
                const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
                const x = cx + radius * Math.cos(-midAngle * RADIAN);
                const y = cy + radius * Math.sin(-midAngle * RADIAN);

                return (
                  <text
                    x={x}
                    y={y}
                    fill="white"
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize="20"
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
                      index === 0 ? '#A4A4A4' :  // Grey for carbs
                      index === 1 ? '#22C55E' :  // Green for protein
                      '#F3AE99'                  // Brown for fat
                    }
                    stroke="#FFFFFF"
                    strokeWidth={4}
                  />
                ))}
              </Pie>
              <Tooltip />
              <Legend 
                layout="vertical" 
                align="center" 
                verticalAlign="middle"
                iconSize={18}
                wrapperStyle={{ 
                  right: 20,
                  fontSize: '18px',
                  fontWeight: 500
                }} 
              />
            </PieChart>
          </ResponsiveContainer>
        </ChartContainer>
      </div>
    </div>
  );
}