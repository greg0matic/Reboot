import { useState, useEffect, useRef } from 'react';
import { NutritionWeekResponse } from '../../../shared/schema';
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer, Tooltip, BarChart, Bar, Legend, ComposedChart, LabelList } from 'recharts';
import { ChartContainer, ChartTooltip } from './ui/chart';
import { ScalingArrow } from './ScalingArrow'; // Import ScalingArrow component
import { NutritionTooltip } from './ui/NutritionTooltip'; // Import NutritionTooltip component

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
  if (weight === null) return '';
  if (isMetric) {
    return weight.toFixed(2); // 2 decimal places for kg
  } else {
    return kgToLbs(weight).toFixed(1); // 1 decimal place for lbs
  }
};

interface CalorieChartProps {
  startDate: Date;
  authFetch: any;
  nutritionWeek?: NutritionWeekResponse;
  selectedDay?: string;
  onDaySelect?: (day: string, dayData?: any) => void; // Modified to accept dayData
}

// Chart data interface for type safety
interface ChartData {
  day: string;
  date: string;
  calories: number;
  deficit?: number;
  protein: number;
  proteinPercent: number;
  carbs: number;
  carbsPercent: number;
  fat: number;
  fatPercent: number;
  weight: number | null;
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
  weight: number | null; // Added weight property
  deficit: number; // Daily calorie deficit (positive) or surplus (negative)
}

export function CalorieChart({ startDate, authFetch, nutritionWeek, selectedDay, onDaySelect }: CalorieChartProps) {
  const [data, setData] = useState<ChartData[]>([]);
  const [containerWidth, setContainerWidth] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const isMetric = useMetricSystem(); // Determine if user is in a metric region
  const weightUnit = isMetric ? 'kg' : 'lbs';

  // Initialize internal selectedDay state if not provided externally
  const [internalSelectedDay, setInternalSelectedDay] = useState<string>('');

  // Use either the external selectedDay or internal state
  const activeDay = selectedDay || internalSelectedDay;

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

  const [prevWeekData, setPrevWeekData] = useState<NutritionWeekResponse | null>(null);

  // State to track first recorded week data
  const [firstWeekData, setFirstWeekData] = useState<NutritionWeekResponse | null>(null);

  // Function to find the first recorded week
  const findFirstRecordedWeek = async () => {
    // Start with today and work backwards
    let currentStartDate = new Date();

    let foundFirstWeek = false;
    let firstWeekData = null;
    let loopCount = 0;
    const MAX_LOOPS = 52; // Limit to one year of lookbacks

    console.log("Starting search for first recorded week...");

    while (!foundFirstWeek && loopCount < MAX_LOOPS) {
      const start = new Date(currentStartDate);
      start.setHours(0, 0, 0, 0);
      const startTime = start.toISOString();

      const end = new Date(start);
      end.setDate(end.getDate() + 6);
      end.setHours(23, 59, 59, 999);
      const endTime = end.toISOString();

      console.log(`Checking week from ${startTime} to ${endTime}`);

      try {
        const response = await authFetch(`/api/nutrition/week?startTime=${startTime}&endTime=${endTime}`);

        if (!response.ok) {
          console.log("API returned non-OK response:", response.status);
          break;
        }

        const weekData = await response.json();

        // Check if there's any nutrition and weight data in this week
        const hasCalorieData = weekData.dailyCalories && 
                       weekData.dailyCalories.some(cal => cal > 0);
        const hasWeightData = weekData.dailyWeights && 
                       weekData.dailyWeights.some(weight => weight !== null);
        const hasData = hasCalorieData && hasWeightData;

        if (hasData) {
          console.log(`Found data for week from ${startTime} to ${endTime}`);

          // Move back one more week to check if it's the first
          const prevWeekEnd = new Date(start);
          prevWeekEnd.setDate(prevWeekEnd.getDate() - 1);
          prevWeekEnd.setHours(23, 59, 59, 999);

          const prevWeekStart = new Date(prevWeekEnd);
          prevWeekStart.setDate(prevWeekStart.getDate() - 6);
          prevWeekStart.setHours(0, 0, 0, 0);

          console.log(`Checking previous week from ${prevWeekStart.toISOString()} to ${prevWeekEnd.toISOString()}`);

          const prevWeekResponse = await authFetch(
            `/api/nutrition/week?startTime=${prevWeekStart.toISOString()}&endTime=${prevWeekEnd.toISOString()}`
          );

          if (prevWeekResponse.ok) {
            const prevWeekData = await prevWeekResponse.json();
            const hasPrevData = prevWeekData.dailyCalories && 
                              prevWeekData.dailyCalories.some(cal => cal > 0);

            if (!hasPrevData) {
              // We found the first week with data!
              foundFirstWeek = true;
              firstWeekData = weekData;
              console.log("FOUND FIRST RECORDED WEEK:", firstWeekData);
              setFirstWeekData(firstWeekData);
            }
          } else {
            // If previous week doesn't exist at all, this is the first week
            foundFirstWeek = true;
            firstWeekData = weekData;
            console.log("FOUND FIRST RECORDED WEEK (previous week query failed):", firstWeekData);
            setFirstWeekData(firstWeekData);
          }
        }

        // Move back a week for the next iteration
        currentStartDate.setDate(currentStartDate.getDate() - 7);
        loopCount++;

      } catch (error) {
        console.error("Error while searching for first week:", error);
        break;
      }
    }

    if (loopCount >= MAX_LOOPS) {
      console.log("Reached maximum number of lookbacks without finding first week");
    }

    // Log the actual first week's date range if found
    if (firstWeekData) {
      console.log("First recorded week date range:", {
        startTime: firstWeekData.startTime,
        endTime: firstWeekData.endTime
      });
    }

    return firstWeekData;
  };

  useEffect(() => {
    // Call the function to find first recorded week only once on component mount
    if (!firstWeekData) {
      findFirstRecordedWeek();
    }

    // Auto-select yesterday's data on initial load
    if (data.length > 0) {
      // Get yesterday's date in the same format as the data
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayString = yesterday.toISOString().split('T')[0]; // YYYY-MM-DD format
      
      // Find yesterday's data or the most recent day if yesterday isn't available
      const dayData = data.find(day => day.date === yesterdayString) || data[data.length - 1];
      
      if (dayData) {
        onDaySelect(dayData.date, dayData);
      }
    }
  }, [firstWeekData, data, onDaySelect]);

  // Define fetchWeekData outside useEffect so it can be called from anywhere in the component
  const fetchWeekData = async () => {
    try {
      // Use the provided startDate as the beginning of our 7-day range
      const start = new Date(startDate);
      start.setHours(0, 0, 0, 0);
      const startTime = start.toISOString();

      // Calculate end date (7 days from start date)
      const end = new Date(start);
      end.setDate(end.getDate() + 6); // 7 days total including start date
      end.setHours(23, 59, 59, 999);
      const endTime = end.toISOString();

      // Previous week data (the 7 days before current week)
      const prevEnd = new Date(start);
      prevEnd.setDate(prevEnd.getDate() - 1);
      prevEnd.setHours(23, 59, 59, 999);
      const prevEndTime = prevEnd.toISOString();

      const prevStart = new Date(prevEnd);
      prevStart.setDate(prevStart.getDate() - 6); // 7 days total for previous week
      prevStart.setHours(0, 0, 0, 0);
      const prevStartTime = prevStart.toISOString();

      console.log('Date Ranges:', {
        currentWeek: { start: startTime, end: endTime },
        prevWeek: { start: prevStartTime, end: prevEndTime }
      });

      // Fetch current week data
      const response = await authFetch(`/api/nutrition/week?startTime=${startTime}&endTime=${endTime}`);

      // Fetch previous week data
      const prevResponse = await authFetch(`/api/nutrition/week?startTime=${prevStartTime}&endTime=${prevEndTime}`);

      if (response.ok && prevResponse.ok) {
        const weekData = await response.json();
        const prevWeekData = await prevResponse.json();

        // Store complete previous week data response
        setPrevWeekData(prevWeekData);

        // Log full raw data arrays for debugging
        console.log('FULL DATA - Current Week:', weekData);
        console.log('FULL DATA - Previous Week:', prevWeekData);
        console.log('Current Week - Daily Calories:', weekData.dailyCalories);
        console.log('Current Week - Daily Totals:', weekData.dailyTotals);
        console.log('Current Week - Daily Weights:', weekData.dailyWeights);
        console.log('Previous Week - Daily Calories:', prevWeekData.dailyCalories);
        console.log('Previous Week - Daily Totals:', prevWeekData.dailyTotals);
        console.log('Previous Week - Daily Weights:', prevWeekData.dailyWeights);
        console.log('Date Ranges Raw:', {
          currentWeek: { start: weekData.startTime, end: weekData.endTime },
          prevWeek: { start: prevWeekData.startTime, end: prevWeekData.endTime }
        });

        // Format the data for chart display
        formatWeekDataForChart(weekData);
      }
    } catch (error) {
      console.error('Error fetching week data:', error);
      setData([]);
      setPrevWeekData([]);
    }
  };

  useEffect(() => {
    fetchWeekData();
  }, [startDate, authFetch]); // React to changes to startDate prop




  // Calculate metrics for this week and previous week
  const calculateWeeklyMetrics = () => {
    if (data.length === 0) return { 
      thisWeekAvg: 0, 
      prevWeekAvg: 0, 
      fatBurn: 0, 
      baseCalories: 0,
      deficit: 0,
      yesterdayWeight: null, 
      eightDaysAgoWeight: null 
    };

    // Calculate average calories for this week
    const thisWeekCalories = data.filter(d => d.calories > 0);
    const avgThisWeek = thisWeekCalories.length > 0 ? 
      thisWeekCalories.reduce((sum, day) => sum + day.calories, 0) / thisWeekCalories.length : 0;

    // Calculate average calories for previous week
    const prevWeekCalories = prevWeekData?.dailyCalories || [];
    const prevWeekCaloriesFiltered = prevWeekCalories.filter(calories => calories > 0);
    const avgPrevWeek = prevWeekCaloriesFiltered.length > 0 ?
      prevWeekCaloriesFiltered.reduce((sum, calories) => sum + calories, 0) / prevWeekCaloriesFiltered.length : 0;

    // Get the calories for the first day with data in the week
    // Define baseCalories once, in one place
    let baseCalories = 0;

    // Find the first non-zero calorie entry in the first week's data
    if (firstWeekData && firstWeekData.dailyCalories) {
      const firstNonZeroCalorie = firstWeekData.dailyCalories.find(cal => cal > 0);
      if (firstNonZeroCalorie) {
        baseCalories = firstNonZeroCalorie;
        console.log("Found base calories from first week:", baseCalories);
      } else {
        console.error("No base calories found in first recorded week data");
      }
    } else {
      console.error("No first week data available");
    }


    // Calculate Fat Burn: (base calories - average calories for this week) * 7 / 3500
    const fatBurn = ((baseCalories - avgThisWeek) * 7 / 3500).toFixed(1);
    const deficit = (baseCalories - avgThisWeek).toFixed(1);


    // For weight calculation - find the most recent weights in both current and previous week
    const lastIndex = data.length - 1;
    const yesterdayWeight = data[lastIndex].weight;

    // Access previous week's weight using dailyWeights array
    const eightDaysAgoWeight = prevWeekData && 
      prevWeekData.dailyWeights && 
      Array.isArray(prevWeekData.dailyWeights) && 
      lastIndex < prevWeekData.dailyWeights.length ? 
        prevWeekData.dailyWeights[lastIndex] : 
        null;

    // Log yesterday's calories with raw data
    console.log("Yesterday's details:", {
      day: data[lastIndex].day, 
      date: new Date(startDate.getTime() + (lastIndex * 24 * 60 * 60 * 1000)).toLocaleDateString(),
      calories: data[lastIndex].calories,
      calories2: prevWeekData?.dailyCalories?.[lastIndex],
      weight: yesterdayWeight,
      weight2: prevWeekData?.dailyWeights?.[0],
    });

    // Log complete calorie and weight data for all days
    console.log("ALL DATA - Complete calorie array:", data.map(d => ({
      day: d.day, 
      calories: d.calories,
      formattedDate: new Date(startDate.getTime() + (data.indexOf(d) * 24 * 60 * 60 * 1000)).toLocaleDateString()
    })));

    console.log("ALL DATA - Complete weight array:", data.map(d => ({
      day: d.day, 
      weight: d.weight,
      formattedDate: new Date(startDate.getTime() + (data.indexOf(d) * 24 * 60 * 60 * 1000)).toLocaleDateString()
    })));

    console.log("ALL DATA - Previous week calories:", Array.isArray(prevWeekData) ? 
      prevWeekData.map((d, i) => ({
        index: i,
        calories: d?.calories
      })) : 
      "prevWeekData is not an array"
    );

    console.log("ALL DATA - Previous week weights:", 
      prevWeekData.dailyWeights ? 
        prevWeekData.dailyWeights.map((w, i) => ({
          index: i,
          weight: w
        })) : 
        "No daily weights in previous week data"
    );

    return { 
      thisWeekAvg: avgThisWeek, 
      prevWeekAvg: avgPrevWeek, 
      fatBurn, 
      baseCalories,
      yesterdayWeight, 
      eightDaysAgoWeight 
    };
  };

  // top metric cards: daily calories, fat burned and weight lost

  const weeklyMetrics = calculateWeeklyMetrics();
  const getYesterdayDateString = () => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    return yesterday.toISOString().slice(0, 10);
  };

  useEffect(() => {
    if (nutritionWeek) {
      // Format week data for the chart
      formatWeekDataForChart(nutritionWeek);
    } else {
      fetchWeekData();
    }
  }, [nutritionWeek, startDate]);

  // Auto-select yesterday's data when chart data is loaded
  useEffect(() => {
    if (data.length > 0 && !selectedDay) {
      const yesterdayDate = getYesterdayDateString();
      const dayData = data.find(day => day.date === yesterdayDate);

      if (dayData) {
        setInternalSelectedDay(yesterdayDate);
        if (onDaySelect) {
          onDaySelect(yesterdayDate, dayData);
        }
      }
    }
  }, [data, selectedDay, onDaySelect]);

  // top line chart: calories and weight

  // Format week data for the chart - moved outside useEffect for wider scope
  const formatWeekDataForChart = (weekData: NutritionWeekResponse) => {
    if (weekData.dailyTotals && weekData.dailyTotals.length > 0) {
      let formattedData = weekData.dailyTotals.map((dayTotals, index) => {
        // Create a date object for this day
        const date = new Date(weekData.startTime);
        date.setDate(date.getDate() + index);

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
          deficit: 0 // We'll update this after calculating weeklyMetrics
        };
      });
      // Calculate weekly metrics to get the baseCalories value
      const metrics = calculateWeeklyMetrics();

      // Now update all items with the correct deficit using the baseCalories from metrics
      formattedData = formattedData.map(day => ({
        ...day,
        deficit: metrics.baseCalories - day.calories
      }));
      setData(formattedData);
    }
  };

  return (
    <div className="flex flex-col h-full gap-1 flex-1 min-h-0" ref={containerRef}>
      <div className="flex justify-between mb-1 w-full">
        <div className="bg-[#AECEEC] backdrop-blur-sm rounded-lg px-3 py-2 text-black font-medium flex-1 relative mx-1">
          <div className="text-[12px] font-medium  top-1 text-left">Daily Calories</div>
          <div className="text-[44px] font-bold text-left leading-none">
            {Math.round(weeklyMetrics.prevWeekAvg - weeklyMetrics.thisWeekAvg)}
          </div>
          <div className="text-[10px] font-normal  text-left">less than prev week</div>
          <div className="text-[24px] font-bold text-left mt-3 mb-1">
            {Math.round(weeklyMetrics.thisWeekAvg)}
          </div>
           <div className="text-[10px] font-normal leading-tight text-left">average daily calories</div>
        </div>
        <div className="bg-[#EDE1F5] backdrop-blur-sm rounded-lg px-3 py-2 text-black font-medium flex-1 relative mx-1">
          <div className="text-[12px]   top-1 text-left">Fat Burned</div>
          <div className="text-[44px] font-bold text-left leading-none">
            {parseFloat(weeklyMetrics.fatBurn) > 0 ? parseFloat(weeklyMetrics.fatBurn) : 0}
          </div>
           <div className="text-[10px] font-normal  text-left">weight equivalent</div>
            <div className="text-[24px] font-bold text-left mt-3 mb-1">
            {Math.round(weeklyMetrics.baseCalories - weeklyMetrics.thisWeekAvg)}
          </div>
           <div className="text-[10px] font-normal leading-tight text-left">average calorie  deficit</div>
        </div>
        <div className="bg-[#D2E8EE] backdrop-blur-sm rounded-lg px-3 py-2 text-black font-medium flex-1 relative mx-1">
          <div className="text-[12px]  top-1 text-left">Weight Lost</div>
          <div className="text-[44px] font-bold text-left leading-none">
            {formatWeight(weeklyMetrics.eightDaysAgoWeight - weeklyMetrics.yesterdayWeight, isMetric)}
          </div>
           <div className="text-[10px] font-normal  text-left">lost this week</div>
            <div className="text-[24px] font-bold text-left mt-3 mb-1">
            {formatWeight(
              (firstWeekData?.dailyWeights?.find(w => w !== null) || 0) - (weeklyMetrics.yesterdayWeight || 0),
              isMetric
            )}
          </div>
           <div className="text-[10px] font-normal  text-left">total weight lost</div>
        </div>
      </div>

      {/* top line chart: calories and weight */}

      <div className="w-full h-[28vh] shrink-0">
        <ChartContainer 
          className="bg-transparent rounded-xl w-full h-full"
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
              <ComposedChart 
                data={data}
                margin={{ left: -10, right: 10, top: 15, bottom: -10 }}
                onClick={(data) => {
                  if (data && data.activePayload) {
                    const day = data.activePayload[0].payload.day;
                    const dayData = data.find(d => d.day === day); // Find the data for the selected day
                    // Update internal state
                    setInternalSelectedDay(day);
                    // Call external handler if provided, passing dayData
                    if (onDaySelect) {
                      onDaySelect(day, dayData);
                    }
                  }
                }}
              >
                <XAxis dataKey="day" padding={{ left: 0, right: 0 }} tick={<text style={{ fill: 'white' }} />} stroke="white" />
                {/* Main Y-axis for calories */}
                <YAxis 
                  yAxisId="calories"
                  width={55} 
                  axisLine={{ stroke: 'white' }}
                  tickLine={{ stroke: 'white' }}
                  ticks={(() => {
                    const maxCalories = Math.max(...data.map(d => d.calories));
                    const roundedMax = Math.ceil(maxCalories / 500) * 500;
                    return Array.from({ length: roundedMax / 500 + 1 }, (_, i) => i * 500);
                  })()}
                />
                {/* Hidden right Y-axis for weight */}
                <YAxis 
                  yAxisId="weight"
                  orientation="right"
                  width={0}
                  domain={['auto', 'auto']}
                  hide={true}
                />
                <ChartTooltip 
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const day = payload[0].payload;
                        return (
                          <div className="custom-tooltip bg-white p-3 rounded-lg shadow-md border border-gray-200">
                            <p className="font-semibold text-gray-900 mb-1">
                              {day.day} - {(() => {
                                const date = new Date(startDate);
                                date.setDate(date.getDate() + data.indexOf(day));
                                return date.toLocaleDateString();
                              })()}
                            </p>
                            <p className="text-sm text-gray-700">
                              <span className="font-medium">Calories:</span> {day.calories}
                            </p>
                            {weeklyMetrics.baseCalories-day.calories > 0 && (
                              <p className="text-sm text-green-600">
                                <span className="font-medium">Deficit:</span> {Math.round(weeklyMetrics.baseCalories-day.calories)} cal
                              </p>
                            )}
                            {weeklyMetrics.baseCalories-day.calories < 0 && (
                              <p className="text-sm text-red-600">
                                <span className="font-medium">Surplus:</span> {Math.abs(Math.round(weeklyMetrics.baseCalories-day.calories))} cal
                              </p>
                            )}
                            {day.weight && (
                              <p className="text-sm text-gray-700">
                                <span className="font-medium">Weight:</span> {formatWeight(day.weight, isMetric)} {weightUnit}
                              </p>
                            )}
                            {/* Macronutrient information */}
                            <div className="mt-2 pt-2 border-t border-gray-100">
                              <p className="text-xs text-gray-500 mb-1">Macronutrients</p>
                              <p className="text-sm text-gray-700 flex items-center">
                                <span className="w-2 h-2 rounded-full mr-2" style={{ backgroundColor: "#22C55E" }}></span>
                                <span className="font-medium">Protein: </span> {Math.round(day.protein)}g ({Math.round(day.proteinPercent)}%)
                              </p>
                              <p className="text-sm text-gray-700 flex items-center">
                                <span className="w-2 h-2 rounded-full mr-2" style={{ backgroundColor: "#F3AE99" }}></span>
                                <span className="font-medium">Fat: </span> {Math.round(day.fat)}g ({Math.round(day.fatPercent)}%)
                              </p>
                              <p className="text-sm text-gray-700 flex items-center">
                                <span className="w-2 h-2 rounded-full mr-2" style={{ backgroundColor: "#A4A4A4" }}></span>
                                <span className="font-medium">Carbs: </span> {Math.round(day.carbs)}g ({Math.round(day.carbsPercent)}%)
                              </p>
                            </div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                <Bar 
                  yAxisId="weight" 
                  dataKey="weight" 
                  fill={(entry) => entry.day === activeDay ? "#0F9ED5" : "rgba(166, 202, 236, 0.5)"}
                  barSize={30}
                  activeBar={{ fill: '#0F9ED5', stroke: '#0F9ED5', strokeWidth: 2 }}
                >
                  <LabelList 
                    dataKey="weight" 
                    position="top" 
                    fill="#555" 
                    fontSize={12}
                    formatter={(value) => formatWeight(value, isMetric)}
                  />
                </Bar>
                <Line 
                  yAxisId="calories"
                  type="monotone" 
                  dataKey="calories" 
                  stroke="#E5E7EB"
                  strokeWidth={4}
                  dot={{
                    r: (entry) => entry.day === activeDay ? 12 : 10,
                    stroke: "#0F9ED5",
                    strokeWidth: (entry) => entry.day === activeDay ? 5 : 4,
                    fill: "white"
                  }}
                  activeDot={{
                    r: 14,
                    stroke: "#0F9ED5",
                    strokeWidth: 6,
                    fill: "white"
                  }}
                />
              </ComposedChart>
              </ResponsiveContainer>
            </div>
            
            {/* NutritionTooltip displayed here */}
            {data.find(d => d.day === activeDay) && (
              <div className="px-4 my-2">
                <NutritionTooltip
                  isVisible={true}
                  day={data.find(d => d.day === activeDay)?.day}
                  date={data.find(d => d.day === activeDay)?.date}
                  calories={data.find(d => d.day === activeDay)?.calories}
                  deficit={data.find(d => d.day === activeDay)?.deficit}
                  protein={data.find(d => d.day === activeDay)?.protein}
                  proteinPercent={data.find(d => d.day === activeDay)?.proteinPercent}
                  carbs={data.find(d => d.day === activeDay)?.carbs}
                  carbsPercent={data.find(d => d.day === activeDay)?.carbsPercent}
                  fat={data.find(d => d.day === activeDay)?.fat}
                  fatPercent={data.find(d => d.day === activeDay)?.fatPercent}
                  weight={data.find(d => d.day === activeDay)?.weight}
                  weightUnit={weightUnit}
                />
              </div>
            )}
            
            <div className="flex justify-between" style={{ padding: `0 ${containerWidth * 0.05}px 0 ${containerWidth * 0.14}px`, marginTop: '0rem', height: '14%' }}>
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

      {/* bottom line chart (macro): protein, carbs, fat */}

      <div className="w-full h-[16vh] shrink-0"> {/* Changed height to match calorie chart */}
        <ChartContainer 
          className="bg-white rounded-xl w-full h-full"
          config={{
            macros: {
              theme: {
                light: "#0EA5E9",
                dark: "#38BDF8"
              }
            }
          }}
        >
          <div className="flex flex-col h-full">
            <div className="flex-1">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={data}
                  margin={{ left: -10, right: 15, top: 15, bottom: -15 }}
                >
                  <XAxis dataKey="day" padding={{ left: 25, right: 20 }} tick={<text style={{ fill: 'white' }} />} stroke="white" />
                  <YAxis 
                    width={56} 
                    axisLine={{ stroke: 'white' }}
                    tickLine={{ stroke: 'white' }}
                    ticks={(() => {
                      const maxPercent = Math.max(
                        ...data.map(d => Math.max(d.carbsPercent, d.proteinPercent, d.fatPercent))
                      );
                      const roundedMax = Math.ceil(maxPercent / 15) * 15;
                      return Array.from({ length: roundedMax / 15 + 1 }, (_, i) => i * 15);
                    })()}
                  />
                  <ChartTooltip 
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        return (
                          <div className="custom-tooltip bg-white p-3 rounded-lg shadow-md border border-gray-200">
                            <p className="font-semibold text-gray-900 mb-1">
                              {payload[0].payload.day} - {(() => {
                                const date = new Date(startDate);
                                date.setDate(date.getDate() + data.indexOf(payload[0].payload));
                                return date.toLocaleDateString('en-US', { year: 'numeric', month: '2-digit', day: '2-digit' });
                              })()}
                            </p>
                            {payload.map((entry, index) => {
                              let color = "#A4A4A4";
                              let name = "Carbs";

                              if (entry.dataKey === "proteinPercent") {
                                color = "#22C55E";
                                name = "Protein";
                              } else if (entry.dataKey === "fatPercent") {
                                color = "#F3AE99";
                                name = "Fat";
                              }

                              return (
                                <p key={index} className="text-sm text-gray-700 flex items-center">
                                  <span className="w-3 h-3 rounded-full mr-2" style={{ backgroundColor: color }}></span>
                                  <span className="font-medium">{name}:</span> {Math.round(entry.value)}%
                                </p>
                              );
                            })}
                          </div>
                        );
                      }
                      return null;
                    }}
                  />

                  <Line 
                    type="monotone"
                    dataKey="carbsPercent"
                    stroke="#E5E7EB"
                    name="Carbs (%)"
                    strokeWidth={4}
                    dot={{
                      r: 4,
                      stroke: "#A4A4A4",
                      strokeWidth: 4,
                      fill: "#A4A4A4"
                    }}
                  />
                  <Line 
                    type="monotone"
                    dataKey="proteinPercent"
                    stroke="#E5E7EB"
                    name="Protein (%)"
                    strokeWidth={4}
                    dot={{
                      r: 4,
                      stroke: "#22C55E",
                      strokeWidth: 4,
                      fill: "#22C55E"
                    }}
                  />
                  <Line 
                    type="monotone"
                    dataKey="fatPercent"
                    stroke="#E5E7EB"                    name="Fat (%)"
                    strokeWidth={4}                    dot={{
                      r: 4,
                      stroke: "#F3AE99",
                      strokeWidth: 4,
                      fill: "#F3AE99"
                    }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </ChartContainer>
      </div>

      {/* bottom metric cards: protein, fat, carbs */}

      <div className="w-full h-[25vh] shrink-0 flex gap-2">
        {/* Protein Metric Card */}
        <div className="flex-1 bg-[#7DE89A] backdrop-blur-sm rounded-lg px-3 py-2 text-black font-medium relative mx-1">
          <div className="text-[12px] font-medium text-left">Protein %</div>
          <div className="text-[44px] font-bold text-left leading-none">
            {data.length > 0 ? (
              prevWeekData?.dailyTotals && 
              prevWeekData.dailyTotals.some(day => day?.protein_g > 0) ? 
                (
                  Math.round(
                    data.reduce((sum, day) => sum + day.proteinPercent, 0) / data.filter(d => d.calories > 0).length -
                    prevWeekData.dailyTotals
                      .filter(day => day && day.calories > 0)
                      .reduce((sum, day) => sum + day.protein_g * 4 / day.calories * 100, 0) / 
                      prevWeekData.dailyTotals.filter(day => day && day.calories > 0).length
                  ) * 10 / 10
                ).toFixed(1) : 
                '0.0'
            ) : '0.0'}
          </div>
          <div className="text-[10px] font-normal text-left">more than prev week</div>
          <div className="text-[24px] font-bold text-left mt-3 mb-1">
            {data.length > 0 ? 
              Math.round(data.reduce((sum, day) => sum + day.proteinPercent, 0) / data.filter(d => d.calories > 0).length) : 
              0
            }%
          </div>
          <div className="text-[10px] font-normal text-left">daily average</div>
        </div>

        {/* Fat Metric Card */}
        <div className="flex-1 bg-[#F3AE99] backdrop-blur-sm rounded-lg px-3 py-2 text-black font-medium relative mx-1">
          <div className="text-[12px] font-medium text-left">Fat %</div>
          <div className="text-[44px] font-bold text-left leading-none">
            {data.length > 0 ? (
              prevWeekData?.dailyTotals && 
              prevWeekData.dailyTotals.some(day => day?.fat_g > 0) ? 
                (
                  Math.round(
                    prevWeekData.dailyTotals
                      .filter(day => day && day.calories > 0)
                      .reduce((sum, day) => sum + day.fat_g * 9 / day.calories * 100, 0) / 
                      prevWeekData.dailyTotals.filter(day => day && day.calories > 0).length -
                    data.reduce((sum, day) => sum + day.fatPercent, 0) / data.filter(d => d.calories > 0).length
                  ) * 10 / 10
                ).toFixed(1) : 
                '0.0'
            ) : '0.0'}
          </div>
          <div className="text-[10px] font-normal text-left">less than prev week</div>
          <div className="text-[24px] font-bold text-left mt-3 mb-1">
            {data.length > 0 ? 
              Math.round(data.reduce((sum, day) => sum + day.fatPercent, 0) / data.filter(d => d.calories > 0).length) : 
              0
            }%
          </div>
          <div className="text-[10px] font-normal text-left">daily average</div>
        </div>

        {/* Carbs Metric Card */}
        <div className="flex-1 bg-[#D0D0D0] backdrop-blur-sm rounded-lg px-3 py-2 text-black font-medium relative mx-1">
          <div className="text-[12px] font-medium text-left">Carbs %</div>
          <div className="text-[44px] font-bold text-left leading-none">
            {data.length > 0 ? (
              prevWeekData?.dailyTotals && 
              prevWeekData.dailyTotals.some(day => day?.carbs_g > 0) ? 
                (
                  Math.round(
                    prevWeekData.dailyTotals
                      .filter(day => day && day.calories > 0)
                      .reduce((sum, day) => sum + day.carbs_g * 4 / day.calories * 100, 0) / 
                      prevWeekData.dailyTotals.filter(day => day && day.calories > 0).length -
                    data.reduce((sum, day) => sum + day.carbsPercent, 0) / data.filter(d => d.calories > 0).length
                  ) * 10 / 10
                ).toFixed(1) : 
                '0.0'
            ) : '0.0'}
          </div>
          <div className="text-[10px] font-normal text-left">less than prev week</div>
          <div className="text-[24px] font-bold text-left mt-3 mb-1">
            {data.length > 0 ? 
              Math.round(data.reduce((sum, day) => sum + day.carbsPercent, 0) / data.filter(d => d.calories > 0).length) : 
              0
            }%
          </div>
          <div className="text-[10px] font-normal text-left">daily average</div>
        </div>
      </div>
    </div>
  );
}