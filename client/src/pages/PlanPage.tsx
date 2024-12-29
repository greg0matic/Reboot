import { Card } from '@/components/ui/card';

export default function PlanPage() {
  return (
    <div className="flex flex-col h-full bg-[#F2F6FC] [background-image:radial-gradient(#E2E7F3_1.5px,transparent_1.5px)] [background-size:16px_16px]">
      <div className="grid grid-cols-2 gap-4 p-4">
        <Card className="p-4">
          <div className="text-4xl font-bold">40</div>
          <div className="text-sm text-gray-500">lb weight reduction goal</div>
        </Card>
        <Card className="p-4">
          <div className="text-4xl font-bold">2,500</div>
          <div className="text-sm text-gray-500">current calories/day</div>
        </Card>
      </div>
      
      <div className="flex-grow space-y-4 px-4">
        <Card className="p-4 bg-white">
          <div className="flex justify-between items-start">
            <div>
              <h2 className="text-xl font-bold text-gray-900">Gradual Plan</h2>
              <p className="text-gray-600">Perfect for building long-term habits.</p>
            </div>
            <div className="text-3xl font-bold">12</div>
          </div>
        </Card>
        
        <Card className="p-4 bg-white">
          <div className="flex justify-between items-start">
            <div>
              <h2 className="text-xl font-bold text-gray-900">Steady Plan</h2>
              <p className="text-gray-600">Perfect for building long-term habits.</p>
            </div>
            <div className="text-3xl font-bold">8</div>
          </div>
        </Card>
        
        <Card className="p-4 bg-white">
          <div className="flex justify-between items-start">
            <div>
              <h2 className="text-xl font-bold text-gray-900">Focused Plan</h2>
              <p className="text-gray-600">Perfect for building long-term habits.</p>
            </div>
            <div className="text-3xl font-bold">4</div>
          </div>
        </Card>
      </div>
      <div className="flex-grow"></div>
    </div>
  );
}