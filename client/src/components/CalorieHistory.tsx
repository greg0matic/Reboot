
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine, ResponsiveContainer } from 'recharts';

interface CalorieData {
  day: string;
  date: string;
  calories: number;
  target: number;
}

const mockData = [
  { day: 'Sat', date: '2024-01-06', calories: 1800, target: 2000 },
  { day: 'Sun', date: '2024-01-07', calories: 2100, target: 2000 },
  { day: 'Mon', date: '2024-01-08', calories: 1950, target: 2000 },
  { day: 'Tue', date: '2024-01-09', calories: 2200, target: 2000 },
  { day: 'Wed', date: '2024-01-10', calories: 1700, target: 2000 },
  { day: 'Thu', date: '2024-01-11', calories: 2050, target: 2000 },
  { day: 'Fri', date: '2024-01-12', calories: 1900, target: 2000 }
];

interface CalorieHistoryProps {
  data?: CalorieData[];
}

export function CalorieHistory({ data = mockData }: CalorieHistoryProps) {
  return (
    <div className="w-full h-[400px] bg-white rounded-lg p-4">
      <h2 className="text-lg font-semibold mb-4">Calorie History</h2>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 20, right: 20, left: 0, bottom: 20 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="day" />
          <YAxis />
          <Tooltip />
          <Bar dataKey="calories" fill="#8884d8" />
          <ReferenceLine y={2000} stroke="#ff0000" strokeDasharray="3 3" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
