
import { CalorieHistory } from '@/components/CalorieHistory';

export default function TrackingPage() {
  return (
    <div className="flex flex-col h-full bg-[#F5F5F5] p-4">
      <h1 className="text-2xl font-bold mb-4">Calorie Tracking</h1>
      <CalorieHistory />
    </div>
  );
}
