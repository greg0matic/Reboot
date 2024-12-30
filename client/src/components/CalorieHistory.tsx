
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine, ResponsiveContainer } from 'recharts';

interface CalorieData {
  day: string;
  date: string;
  calories: number;
  target: number;
}

interface CalorieHistoryProps {
  data: CalorieData[];
}

export function CalorieHistory({ data }: CalorieHistoryProps) {
  return (
    <div className="w-full h-[400px] bg-white rounded-lg p-4">
      <h2 className="text-lg font-semibold mb-4">Calorie History</h2>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 20, right: 20, left: 20, bottom: 20 }}>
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
