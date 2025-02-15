import { CalorieHistory } from '@/components/CalorieHistory';

// Sample data - you'll want to fetch this from your API
const sampleData = [
  { day: 'Mon', date: '2024-01-01', calories: 2100, target: 2000 },
  { day: 'Tue', date: '2024-01-02', calories: 1800, target: 2000 },
  { day: 'Wed', date: '2024-01-03', calories: 2300, target: 2000 },
  { day: 'Thu', date: '2024-01-04', calories: 1950, target: 2000 },
  { day: 'Fri', date: '2024-01-05', calories: 2200, target: 2000 },
];

export default function TrackingPage() {
  return (
    <div className="flex flex-col h-full bg-[#F5F5F5] p-4">
      <h1 className="text-2xl font-bold mb-4">Calorie Tracking</h1>
      <CalorieHistory data={sampleData} />
    </div>
  );
}