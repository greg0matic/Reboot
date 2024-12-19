import { ReactNode } from 'react';
import { Card } from '@/components/ui/card';

interface MobileFrameProps {
  children: ReactNode;
}

export function MobileFrame({ children }: MobileFrameProps) {
  return (
    <Card className="w-[375px] h-[812px] relative rounded-[60px] border-[14px] border-black overflow-hidden shadow-xl bg-background">
      {/* Notch */}
      <div className="absolute top-0 left-1/2 transform -translate-x-1/2 w-[40%] h-7 bg-black rounded-b-3xl z-[1]" />
      
      {/* Content */}
      <div className="w-full h-full overflow-hidden relative">
        <div className="absolute inset-0 overflow-auto">
          {children}
        </div>
      </div>

      {/* Home Indicator */}
      <div className="absolute bottom-2 left-1/2 transform -translate-x-1/2 w-32 h-1 bg-black rounded-full z-[1]" />
    </Card>
  );
}
