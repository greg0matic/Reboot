
import { Card } from '@/components/ui/card';
import hamburger from '../assets/hamburger.png';

export default function GoalsPage() {
  return (
    <div className="flex flex-col h-full bg-[#F2F6FC] [background-image:radial-gradient(#E2E7F3_1.5px,transparent_1.5px)] [background-size:16px_16px] pt-8 px-4 pb-4">
      <Card className="p-2 mb-1 bg-white border-0 relative">
        <img 
          src={hamburger}
          alt="Hamburger"
          className="absolute top-2 right-2 w-24 h-24 object-cover rounded-lg"
        />
        <div className="font-semibold text-gray-900 mb-1 text-xl">
          My Goals
        </div>
        <div className="text-base text-gray-600">
          Daily Targets
        </div>
      </Card>
    </div>
  );
}
