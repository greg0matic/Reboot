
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
    <div className="flex flex-col h-full bg-[#F2F6FC] [background-image:radial-gradient(#E2E7F3_1.5px,transparent_1.5px)] [background-size:16px_16px] p-4">
      <CalorieHistory data={sampleData} />
    </div>
  );
}
