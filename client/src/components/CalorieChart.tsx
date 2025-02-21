
import React from 'react';
import { ChartContainer } from './ui/chart';
import { PieChart, Pie, Cell } from 'recharts';

interface CalorieChartProps {
  startDate: Date;
  authFetch: any;
}

export function CalorieChart({ startDate, authFetch }: CalorieChartProps) {
  const pieChartData = [
    { name: 'Completed', value: 75 },
    { name: 'Remaining', value: 25 },
  ];

  const COLORS = ['#0088FE', '#FFFFFF'];

  return (
    <div className="w-full h-full flex flex-col gap-4">
      <div className="w-full aspect-[3/1] flex gap-4">
        <div className="w-1/2">
          <ChartContainer 
            className="bg-white rounded-lg pr-2 pt-2 pb-2 pl-0 h-full pie-chart-container"
            config={{
              macros: {
                theme: {
                  light: '#E3F5FF',
                  dark: '#0C4A6E',
                },
              },
            }}
          >
            <PieChart>
              <Pie
                data={pieChartData}
                cx="50%"
                cy="50%"
                outerRadius="100%"
                dataKey="value"
                startAngle={90}
                endAngle={450}
              >
                {pieChartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
            </PieChart>
          </ChartContainer>
        </div>
        <div className="w-1/2">
          <ChartContainer 
            className="bg-white rounded-lg pr-2 pt-2 pb-2 pl-0 h-full pie-chart-container"
            config={{
              macros: {
                theme: {
                  light: '#E3F5FF',
                  dark: '#0C4A6E',
                },
              },
            }}
          >
            <PieChart>
              <Pie
                data={pieChartData}
                cx="50%"
                cy="50%"
                outerRadius="100%"
                dataKey="value"
                startAngle={90}
                endAngle={450}
              >
                {pieChartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
            </PieChart>
          </ChartContainer>
        </div>
      </div>
    </div>
  );
}
