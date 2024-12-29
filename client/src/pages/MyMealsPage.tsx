
import { Card } from '@/components/ui/card';

export default function MyMealsPage() {
  return (
    <div className="flex flex-col min-h-[calc(100vh-env(safe-area-inset-top)-env(safe-area-inset-bottom))] bg-[#F2F6FC] [background-image:radial-gradient(#E2E7F3_1.5px,transparent_1.5px)] [background-size:16px_16px] pt-8 px-4 pb-20">
      <Card className="p-4 bg-white border-0">
        <h1 className="text-xl font-semibold text-gray-900">My Meals</h1>
      </Card>
    </div>
  );
}
