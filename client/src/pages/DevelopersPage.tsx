
import { ScrollArea } from '@/components/ui/scroll-area';

interface DevelopersPageProps {
  onBack?: () => void;
}

export default function DevelopersPage({ onBack }: DevelopersPageProps) {
  return (
    <div className="h-full bg-[#F2F6FC] [background-image:radial-gradient(#E2E7F3_1.5px,transparent_1.5px)] [background-size:16px_16px]">
      <div className="px-4 pt-4">
        {/* Back Button */}
        <button 
          onClick={onBack} 
          className="w-8 h-8 flex items-center justify-center mb-4"
        >
          <img src="../assets/noun-back-button-2916775.png" alt="Back" className="w-6 h-6" />
        </button>

        {/* Content */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-black">Developers</h1>
        </div>

        <ScrollArea className="h-[calc(100vh-180px)]">
          <div className="space-y-4">
            {/* Add your developer content here */}
            <div className="bg-white/80 backdrop-blur-sm shadow-lg rounded-lg p-4">
              <h2 className="text-xl font-semibold mb-2">API Documentation</h2>
              <p className="text-gray-600">Coming soon...</p>
            </div>
          </div>
        </ScrollArea>
      </div>
    </div>
  );
}
