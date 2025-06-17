
import React, { useState, useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { NutritionWeekResponse } from '../../../shared/schema';
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer, Tooltip, BarChart, Bar, Legend, ComposedChart, LabelList } from 'recharts';
import { ChartContainer, ChartTooltip } from '@/components/ui/chart';
import { ScalingArrow } from '@/components/ScalingArrow';
import { NutritionTooltip } from '@/components/ui/NutritionTooltip';
import backButton from '@/assets/noun-back-button-2916775.png';

// Helper function to detect if user is in a metric region
const useMetricSystem = (): boolean => {
  // List of countries that don't use the metric system
  const nonMetricCountries = ['US', 'LR', 'MM']; // USA, Liberia, Myanmar

  try {
    // Get user's region from browser
    const userLocale = navigator.language;
    const userRegion = new Intl.Locale(userLocale).region;
    return !nonMetricCountries.includes(userRegion || '');
  } catch (error) {
    // Default to metric if we can't determine
    console.error('Error determining region:', error);
    return true;
  }
};

// Helper functions for weight conversion and formatting
const kgToLbs = (kg: number): number => kg * 2.20462;
const formatWeight = (weight: number | null, isMetric: boolean): string => {
  if (weight === null || weight === undefined) return '0';
  if (isMetric) {
    return weight.toFixed(1); // 1 decimal place for kg
  } else {
    return kgToLbs(weight).toFixed(1); // 1 decimal place for lbs
  }
};

// Chart data interface for type safety
interface ChartData {
  day: string;
  date: string;
  calories: number;
  carbs: number;
  protein: number;
  fat: number;
  fatBurn: number;
  weightLost: number;
  totalWeightLost: number;
  carbsPercent: number;
  proteinPercent: number;
  fatPercent: number;
  weight: number | null; // Added weight property
  deficit: number; // Daily calorie deficit (positive) or surplus (negative)
}

export default function TrackingPage({authFetch}) {
  const [currentWeekStart, setCurrentWeekStart] = useState(() => {
    const now = new Date();
    // Set to start of day 7 days ago in local time
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7);
    console.log('Initial date range:', date.toISOString());
    return date;
  });

  // Chart-related state
  const [data, setData] = useState<ChartData[]>([]);
  const [containerWidth, setContainerWidth] = useState(0);
  const [weekData, setWeekData] = useState<NutritionWeekResponse | null>(null);
  const [prevWeekData, setPrevWeekData] = useState<NutritionWeekResponse | null>(null);
  const [activeDay, setActiveDay] = useState<string>('');
  const containerRef = useRef<HTMLDivElement>(null);
  const isMetric = useMetricSystem();
  const weightUnit = isMetric ? 'kg' : 'lbs';

  const containerStyle = {
    backgroundColor: 'white',
    minHeight: '100vh'
  };

  const navigateWeek = (direction: 'prev' | 'next') => {
    const newDate = new Date(currentWeekStart);
    newDate.setDate(newDate.getDate() + (direction === 'next' ? 7 : -7));
    console.log(`Navigating to ${direction} week:`, newDate.toISOString());
    setCurrentWeekStart(newDate);
  };

  const navigate = (path: string) => {
    window.location.href = path;
  };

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

  // Helper function to create date range for a week
  const createWeekDateRange = (startDate: Date) => {
    const start = new Date(startDate);
    start.setHours(0, 0, 0, 0);

    const end = new Date(start);
    end.setDate(end.getDate() + 6);
    end.setHours(23, 59, 59, 999);

    return {
      start,
      end,
      startTime: start.toISOString(),
      endTime: end.toISOString()
    };
  };

  // Auto-select yesterday's data on initial load
  useEffect(() => {
    if (data.length > 0) {
      // Get yesterday's date in the same format as the data
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayString = yesterday.toISOString().split('T')[0]; // YYYY-MM-DD format

      // Find yesterday's data or the most recent day if yesterday isn't available
      const dayData = data.find(day => day.date === yesterdayString) || data[data.length - 1];

      if (dayData) {
        setActiveDay(dayData.day);
      }
    }
  }, [data]);

  // Define fetchWeekData function
  const fetchWeekData = async () => {
    try {
      // Use helper function to create date ranges
      const currentWeekRange = createWeekDateRange(currentWeekStart);

      // Create previous week date range
      const prevStartDate = new Date(currentWeekStart);
      prevStartDate.setDate(prevStartDate.getDate() - 7);
      const prevWeekRange = createWeekDateRange(prevStartDate);

      // Fetch current week data
      const response = await authFetch(`/api/nutrition/week?startTime=${currentWeekRange.startTime}&endTime=${currentWeekRange.endTime}`);

      // Fetch previous week data
      const prevResponse = await authFetch(`/api/nutrition/week?startTime=${prevWeekRange.startTime}&endTime=${prevWeekRange.endTime}`);

      if (response.ok && prevResponse.ok) {
        const currentWeekData = await response.json();
        const prevWeekData = await prevResponse.json();

        // Store complete week data responses
        setWeekData(currentWeekData);
        setPrevWeekData(prevWeekData);

        // Log full raw data arrays for debugging
        console.log('FULL DATA - Current Week:', currentWeekData);
        console.log('FULL DATA - Previous Week:', prevWeekData);

        // Format the data for chart display
        formatWeekDataForChart(currentWeekData);
      }
    } catch (error) {
      console.error('Error fetching week data:', error);
      setData([]);
      setPrevWeekData([]);
    }
  };

  useEffect(() => {
    fetchWeekData();
  }, [currentWeekStart, authFetch]);

  // Calculate metrics for this week and previous week
  const calculateWeeklyMetrics = () => {
    if (data.length === 0 || !weekData) return { 
      thisWeekAvg: 0, 
      prevWeekAvg: 0, 
      fatBurn: 0, 
      baselineCalories: 0,
      baselineWeight: 0 ,
      deficit: 0,
      yesterdayWeight: null, 
      eightDaysAgoWeight: null 
    };

    // Get baselines data from weekData
    const baselineCalories = weekData.baselineCalories || 0;
    const baselineWeight = weekData.baselineWeight || 0 ;

    // Calculate average calories for this week
    const thisWeekCalories = data.filter(d => d.calories > 0);
    const avgThisWeek = thisWeekCalories.length > 0 ? 
      thisWeekCalories.reduce((sum, day) => sum + day.calories, 0) / thisWeekCalories.length : 0;

    // Calculate average calories for previous week
    const prevWeekCalories = prevWeekData?.dailyCalories || [];
    const prevWeekCaloriesFiltered = prevWeekCalories.filter(calories => calories > 0);
    const avgPrevWeek = prevWeekCaloriesFiltered.length > 0 ?
      prevWeekCaloriesFiltered.reduce((sum, calories) => sum + calories, 0) / prevWeekCaloriesFiltered.length : 0;

    // Calculate Fat Burn: (base calories - average calories for this week) * 7 / 3500
    const fatBurn = ((baselineCalories - avgThisWeek) * 7 / 3500).toFixed(1);
    const deficit = (baselineCalories - avgThisWeek).toFixed(1);

    // For weight calculation - find the most recent weights in both current and previous week
    const lastIndex = data.length - 1;
    const yesterdayWeight = data[lastIndex]?.weight || null;

    // Access previous week's weight using dailyWeights array
    const eightDaysAgoWeight = prevWeekData && 
      prevWeekData.dailyWeights && 
      Array.isArray(prevWeekData.dailyWeights) && 
      lastIndex < prevWeekData.dailyWeights.length ? 
        prevWeekData.dailyWeights[lastIndex] : 
        null;

    const weightLost = (eightDaysAgoWeight && yesterdayWeight) ? (eightDaysAgoWeight - yesterdayWeight) : 0;
    const totalWeightLost = (baselineWeight && yesterdayWeight) ? (baselineWeight - yesterdayWeight) : 0;

    return { 
      thisWeekAvg: avgThisWeek, 
      prevWeekAvg: avgPrevWeek, 
      fatBurn, 
      weightLost,
      totalWeightLost,
      deficit,
      baselineCalories,
      yesterdayWeight, 
      eightDaysAgoWeight 
    };
  };

  const weeklyMetrics = calculateWeeklyMetrics();
  
  const getYesterdayDateString = () => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    return yesterday.toISOString().slice(0, 10);
  };

  // Auto-select yesterday's data when chart data is loaded
  useEffect(() => {
    if (data.length > 0 && !activeDay) {
      const yesterdayDate = getYesterdayDateString();
      const dayData = data.find(day => day.date === yesterdayDate);

      if (dayData) {
        setActiveDay(dayData.day);
      } else if (data[data.length - 1]) {
        // If yesterday's data is not found, use the most recent day
        const mostRecentDay = data[data.length - 1];
        setActiveDay(mostRecentDay.day);
      }
    }
  }, [data, activeDay]);

  // Format week data for the chart
  const formatWeekDataForChart = (weekData: NutritionWeekResponse) => {
    if (weekData.dailyTotals && weekData.dailyTotals.length > 0) {
      let formattedData = weekData.dailyTotals.map((dayTotals, index) => {
        // Create a date object for this day - use startDate directly for consistency
        // Convert startTime to a Date object and ensure it's treated as UTC
        const start = new Date(weekData.startTime);
        // Create a new date based on the date components to avoid timezone issues
        const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + index);

        // Calculate macronutrient calorie percentages
        const carbsCalories = dayTotals.carbs_g * 4;
        const proteinCalories = dayTotals.protein_g * 4;
        const fatCalories = dayTotals.fat_g * 9;
        const totalCalories = dayTotals.calories || 0;

        // Get the weight for this day from dailyWeights if it exists
        let weight = null;
        if (weekData.dailyWeights && weekData.dailyWeights[index]) {
          weight = weekData.dailyWeights[index];
        }

        const day = date.toLocaleDateString('en-US', { weekday: 'short' });
        return {
          day: day,
          date: date.toISOString().slice(0, 10),
          calories: totalCalories,
          carbs: dayTotals.carbs_g,
          protein: dayTotals.protein_g,
          fat: dayTotals.fat_g,
          weight: weight,
          carbsPercent: carbsCalories / (totalCalories || 1) * 100,
          proteinPercent: proteinCalories / (totalCalories || 1) * 100,
          fatPercent: fatCalories / (totalCalories || 1) * 100,
          deficit: weekData.baselineCalories - totalCalories,
        };
      });
      setData(formattedData);
    }
  };

  return (
    <div style={containerStyle} className="flex flex-col min-h-screen overflow-hidden">
      <div className="flex flex-col flex-1 pl-4 pr-4 pb-1 gap-0 overflow-hidden">
        <div className="flex flex-col gap-4 shrink-0 h-[7vh]">
          <div className="flex items-center rounded-lg mr-4">
            <div className="h-10 w-10 flex items-center justify-center">
              <img
                src={backButton}
                alt="Back Button"
                className="h-8 w-8 object-contain cursor-pointer"
                onClick={() => navigate('/')}
              />
            </div>
            <div className="flex-1 flex items-center justify-center gap-3 p-2">
              <button 
                onClick={() => navigateWeek('prev')}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
              >
                <ChevronLeft className="h-6 w-6 text-gray-600" />
              </button>
              <div className="flex items-center gap-2">
                <span className="font-medium text-gray-700 text-[5vw]">
                {currentWeekStart.toLocaleDateString('en-US', { 
                  month: 'short', 
                  day: 'numeric' 
                })} - {
                  new Date(currentWeekStart.getTime() + 6 * 24 * 60 * 60 * 1000)
                    .toLocaleDateString('en-US', { 
                      month: 'short', 
                      day: 'numeric' 
                    })
                }
                </span>
              </div>
              <button 
                onClick={() => navigateWeek('next')}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
              >
                <ChevronRight className="h-6 w-6 text-gray-600" />
              </button>
            </div>
          </div>
        </div>

        {/* Chart content - moved from CalorieChart */}
        <div className="flex flex-col h-full gap-0 flex-1 min-h-0" ref={containerRef}>
          <div className="flex justify-between mb-1 w-full">
            <div className="bg-[#AECEEC] backdrop-blur-sm rounded-lg px-[2vw] py-[0.5vh] text-black font-medium flex-[4] relative mx-1">
              <div className="text-[3.5vw] font-medium top-1 text-left">Daily Calories</div>
              <div className={`text-[12vw] font-bold text-left leading-none ${weeklyMetrics.prevWeekAvg - weeklyMetrics.thisWeekAvg < 0 ? 'text-red-500' : ''}`}>
                {Math.abs(Math.round(weeklyMetrics.prevWeekAvg - weeklyMetrics.thisWeekAvg))}
              </div>
              <div className={`text-[2.5vw] font-normal text-left leading-tight ${weeklyMetrics.prevWeekAvg - weeklyMetrics.thisWeekAvg < 0 ? 'text-red-500' : ''}`}>
                {weeklyMetrics.prevWeekAvg - weeklyMetrics.thisWeekAvg < 0 ? 'more than prev week' : 'less than prev week'}
              </div>
              <div className="text-[7vw] font-bold text-left mt-2 mb-1">
                {Math.round(weeklyMetrics.thisWeekAvg)}
              </div>
              <div className="text-[2.5vw] font-normal leading-tight text-left">average daily calories</div>
            </div>
            <div className="bg-[#EDE1F5] backdrop-blur-sm rounded-lg px-[2vw] py-[0.5vh] text-black font-medium flex-[3] relative mx-1">
              <div className="text-[3.5vw] top-1 text-left">Fat</div>
              <div className={`text-[12vw] font-bold text-left leading-none ${parseFloat(weeklyMetrics.fatBurn) < 0 ? 'text-red-500' : ''}`}>
                {Math.abs(parseFloat(weeklyMetrics.fatBurn))}
              </div>
              <div className={`text-[2.5vw] font-normal text-left leading-tight ${parseFloat(weeklyMetrics.fatBurn) < 0 ? 'text-red-500' : ''}`}>
                {parseFloat(weeklyMetrics.fatBurn) < 0 ? 'gained this week' : 'burned this week'}
              </div>
              <div className="text-[7vw] font-bold text-left mt-2 mb-1">
                {Math.round(weeklyMetrics.deficit)}
              </div>
              <div className="text-[2.5vw] font-normal leading-tight text-left">average calorie deficit</div>
            </div>
            <div className="bg-[#D2E8EE] backdrop-blur-sm rounded-lg px-[2vw] py-[0.5vh] text-black font-medium flex-[4] relative mx-1">
              <div className="text-[3.5vw] top-1 text-left">Weight</div>
              <div className={`text-[12vw] font-bold text-left leading-none ${weeklyMetrics.weightLost < 0 ? 'text-red-500' : ''}`}>
                {formatWeight(Math.abs(weeklyMetrics.weightLost), isMetric)}
              </div>
              <div className={`text-[2.5vw] font-normal text-left leading-tight ${weeklyMetrics.weightLost < 0 ? 'text-red-500' : ''}`}>
                {weeklyMetrics.weightLost < 0 ? 'gained this week' : 'lost this week'}
              </div>
              <div className="text-[7vw] font-bold text-left mt-2 mb-1">
                {formatWeight(weeklyMetrics.totalWeightLost, isMetric)}
              </div>
              <div className="text-[2.5vw] font-normal leading-tight text-left">total weight lost</div>
            </div>
          </div>

          {/* Chart container */}
          <div className="w-full flex-1 mt-3 min-h-0">
            <div className="bg-transparent rounded-xl w-full h-full" style={{ aspectRatio: 'auto' }}>
              <ChartContainer 
                className="w-full h-full"
                config={{
                  calories: {
                    theme: {
                      light: "#0EA5E9",
                      dark: "#38BDF8"
                    }
                  }
                }}
              >
                <div className="h-full">
                <ResponsiveContainer>
                <ComposedChart 
                  data={data}
                  margin={{ left: -10, right: 10, top: 10, bottom: -10}}
                  onClick={(event) => {
                    if (event && event.activePayload && event.activePayload.length > 0) {
                      const clickedData = event.activePayload[0].payload;
                      const day = clickedData.day;
                      setActiveDay(day);
                    }
                  }}
                >
                  <XAxis 
                    dataKey="day" 
                    padding={{ left: 25, right: 0 }} 
                    tick={{ fill: '#374151', fontSize: 12 }} 
                    stroke="#9CA3AF" 
                    axisLine={{ stroke: '#E5E7EB' }}
                    tickLine={{ stroke: '#E5E7EB' }}
                  />
                  <YAxis 
                    yAxisId="calories"
                    width={0} 
                    axisLine={{ stroke: 'white' }}
                    tickLine={{ stroke: 'white' }}
                    domain={['auto', 'auto']}
                    hide={true}
                  />
                  <YAxis 
                    yAxisId="weight"
                    orientation="right"
                    width={0}
                    domain={['auto', 'auto']}
                    hide={true}
                  />
                  <Bar 
                    yAxisId="weight" 
                    dataKey="weight" 
                    fill="#D2E8EE"
                    barSize={30}
                    stroke="#0F9ED5"
                    strokeWidth={0}
                  >
                    <LabelList 
                      dataKey="weight" 
                      position="top" 
                      fill="font-medium" 
                      fontSize="0.75em"
                      formatter={(value) => formatWeight(value, isMetric)}
                    />
                  </Bar>
                  <Line 
                    yAxisId="calories"
                    type="monotone" 
                    dataKey="calories" 
                    stroke="#E5E7EB"
                    strokeWidth={4}
                    dot={(props) => {
                      const isActive = props.payload && props.payload.day === activeDay;
                      return (
                        <circle
                          key={`dot-${props.payload?.day || props.index || Math.random()}`}
                          cx={props.cx}
                          cy={props.cy}
                          r={isActive ? 8 : 6}
                          stroke="#0F9ED5"
                          strokeWidth={isActive ? 3 : 2}
                          fill="white"
                        />
                      );
                    }}
                  />
                </ComposedChart>
                </ResponsiveContainer>
                </div>
              </ChartContainer>
            </div>
          </div>

          {/* Independent Nutrition Tooltip */}
          <div className="w-full px-2 mt-1 mb-3 overflow-hidden">
            <div className="bg-white pt-2 pl-3 pr-3 rounded-lg border border-gray-200 w-full">
              <div className="flex justify-between items-center mb-0.5">
                <button 
                  onClick={() => {
                    const currentIndex = data.findIndex(d => d.day === activeDay);
                    if (currentIndex > 0) {
                      setActiveDay(data[currentIndex - 1].day);
                    }
                  }}
                  className="text-gray-600 hover:text-gray-900 px-2 py-1"
                >
                  {"<"}
                </button>
                <div className="text-center font-semibold text-gray-900 text-[5vw]">
                {data.find(d => d.day === activeDay)?.day} - {
                  (() => {
                    console.log("Active day:", activeDay);
                    const dayData = data.find(d => d.day === activeDay);
                    if (dayData?.date) {
                      console.log("Date from data:", dayData.date);
                      // Split date string and create date in local timezone
                      const [year, month, day] = dayData.date.split('-').map(Number);
                      const date = new Date(year, month - 1, day);
                      const options = { 
                        month: 'short', 
                        day: 'numeric',
                      };
                      console.log("Created Date object:", date);
                      return date.toLocaleDateString('en-US', options);
                    }
                    return '';
                  })()
                }
                </div>
                <button 
                  onClick={() => {
                    const currentIndex = data.findIndex(d => d.day === activeDay);
                    if (currentIndex < data.length - 1) {
                      setActiveDay(data[currentIndex + 1].day);
                    }
                  }}
                  className="text-gray-600 hover:text-gray-900 px-2 py-1"
                >
                  {">"}
                </button>
              </div>

              {/* Two-column layout for data */}
              <div className="flex">
                {/* Left column: Calories, Deficit/Surplus, Weight */}
                <div className="flex-1 pr-2 border-r border-gray-200">
                  <p className="text-[4vw] text-gray-700 flex items-center">
                    <span className="font-medium mr-1">Calories:</span>{data.find(d => d.day === activeDay)?.calories || 0}
                  </p>

                  {(() => {
                    const dayData = data.find(d => d.day === activeDay);
                    const deficit = dayData?.deficit || 0;

                    if (deficit > 0) {
                      return (
                        <p className="text-[4vw] text-green-600 flex items-center">
                          <span className="font-medium mr-1">Deficit:</span>{Math.round(deficit)} cal
                        </p>
                      );
                    } else if (deficit < 0) {
                      return (
                        <p className="text-[4vw] text-red-600 flex items-center">
                          <span className="font-medium mr-1">Surplus:</span>{Math.abs(Math.round(deficit))} cal
                        </p>
                      );
                    }
                    return null;
                  })()}

                  {(() => {
                    const weight = data.find(d => d.day === activeDay)?.weight;
                    if (weight) {
                      return (
                        <p className="text-[4vw] text-gray-700 flex items-center">
                          <span className="font-medium mr-1">Weight:</span>{formatWeight(weight, isMetric)} {weightUnit}
                        </p>
                      );
                    }
                    return null;
                  })()}
                </div>

                {/* Right column: Macronutrients */}
                <div className="flex-1 pl-2 pr-2">
                  <p className="text-[3vw] text-gray-500 mb-1">Macronutrients</p>
                  <p className="text-[4vw] text-gray-700 flex items-center">
                    <span className="w-2 h-2 rounded-full mr-2" style={{ backgroundColor: "#22C55E" }}></span>
                    <span className="font-medium mr-1">Protein:</span>{Math.round(data.find(d => d.day === activeDay)?.protein || 0)}g 
                    ({Math.round(data.find(d => d.day === activeDay)?.proteinPercent || 0)}%)
                  </p>
                  <p className="text-[4vw] text-gray-700 flex items-center">
                    <span className="w-2 h-2 rounded-full mr-2" style={{ backgroundColor: "#F3AE99" }}></span>
                    <span className="font-medium mr-1">Fat:</span>{Math.round(data.find(d => d.day === activeDay)?.fat || 0)}g 
                    ({Math.round(data.find(d => d.day === activeDay)?.fatPercent || 0)}%)
                  </p>
                  <p className="text-[4vw] text-gray-700 flex items-center">
                    <span className="w-2 h-2 rounded-full mr-2" style={{ backgroundColor: "#A4A4A4" }}></span>
                    <span className="font-medium mr-1">Carbs:</span>{Math.round(data.find(d => d.day === activeDay)?.carbs || 0)}g 
                    ({Math.round(data.find(d => d.day === activeDay)?.carbsPercent || 0)}%)
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-between mb-1 w-full">
            <div className="bg-[#7DE89A] backdrop-blur-sm rounded-lg px-[2vw] py-[0.5vh] text-black font-medium flex-1 relative mx-1">
              <div className="text-[3.5vw] font-medium top-1 text-left">Protein</div>
              <div className="text-[12vw] font-bold text-left leading-none">
                {data.length > 0 ? 
                  (() => {
                    const daysWithCalories = data.filter(d => d.calories > 0);
                    const totalProteinCalories = daysWithCalories.reduce((sum, day) => sum + (day.protein * 4), 0);
                    const totalCalories = daysWithCalories.reduce((sum, day) => sum + day.calories, 0);
                    return totalCalories > 0 ? Math.round((totalProteinCalories / totalCalories) * 100) : 0;
                  })() : 0
                }<span className="text-[6vw]">%</span>
              </div>
              <div className="text-[7vw] font-semibold text-left leading-none mt-1">
                {(() => {
                  const daysWithCalories = data.filter(d => d.calories > 0);
                  return daysWithCalories.length > 0 ? 
                    Math.round(data.reduce((sum, day) => sum + day.protein, 0) / daysWithCalories.length) : 
                    0;
                })()}<span className="text-[4vw]">g</span>
              </div>
              <div className="text-[2.5vw] font-normal text-left leading-tight mt-1">daily average</div>
            </div>
            <div className="bg-[#F3AE99] backdrop-blur-sm rounded-lg px-[2vw] py-[0.5vh] text-black font-medium flex-1 relative mx-1">
              <div className="text-[3.5vw] top-1 text-left">Fat</div>
              <div className="text-[12vw] font-bold text-left leading-none">
                {data.length > 0 ? 
                  (() => {
                    const daysWithCalories = data.filter(d => d.calories > 0);
                    const totalFatCalories = daysWithCalories.reduce((sum, day) => sum + (day.fat * 9), 0);
                    const totalCalories = daysWithCalories.reduce((sum, day) => sum + day.calories, 0);
                    return totalCalories > 0 ? Math.round((totalFatCalories / totalCalories) * 100) : 0;
                  })() : 0
                }<span className="text-[6vw]">%</span>
              </div>
              <div className="text-[7vw] font-semibold text-left leading-none mt-1">
                {(() => {
                  const daysWithCalories = data.filter(d => d.calories > 0);
                  return daysWithCalories.length > 0 ? 
                    Math.round(data.reduce((sum, day) => sum + day.fat, 0) / daysWithCalories.length) : 
                    0;
                })()}<span className="text-[4vw]">g</span>
              </div>
              <div className="text-[2.5vw] font-normal text-left leading-tight mt-1">daily average</div>
            </div>
            <div className="bg-[#D0D0D0] backdrop-blur-sm rounded-lg px-[2vw] py-[0.5vh] text-black font-medium flex-1 relative mx-1">
              <div className="text-[3.5vw] top-1 text-left">Carbs</div>
              <div className="text-[12vw] font-bold text-left leading-none">
                {data.length > 0 ? 
                  (() => {
                    const daysWithCalories = data.filter(d => d.calories > 0);
                    const totalCarbCalories = daysWithCalories.reduce((sum, day) => sum + (day.carbs * 4), 0);
                    const totalCalories = daysWithCalories.reduce((sum, day) => sum + day.calories, 0);
                    return totalCalories > 0 ? Math.round((totalCarbCalories / totalCalories) * 100) : 0;
                  })() : 0
                }<span className="text-[6vw]">%</span>
              </div>
              <div className="text-[7vw] font-semibold text-left leading-none mt-1">
                {(() => {
                  const daysWithCalories = data.filter(d => d.calories > 0);
                  return daysWithCalories.length > 0 ? 
                    Math.round(data.reduce((sum, day) => sum + day.carbs, 0) / daysWithCalories.length) : 
                    0;
                })()}<span className="text-[4vw]">g</span>
              </div>
              <div className="text-[2.5vw] font-normal text-left leading-tight mt-1">daily average</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
