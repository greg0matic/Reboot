import { ReactNode } from 'react';
import { Card } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export type DeviceType = 'iphone-14' | 'pixel-7' | 'ipad-mini' | 'galaxy-fold';

interface DevicePreset {
  width: string;
  height: string;
  borderRadius: string;
  notchWidth?: string;
  notchHeight?: string;
  hasHomeIndicator?: boolean;
  name: string;
}

export const devicePresets: Record<DeviceType, DevicePreset> = {
  'iphone-14': {
    width: '375px',
    height: '812px',
    borderRadius: '60px',
    notchWidth: '40%',
    notchHeight: '28px',
    hasHomeIndicator: true,
    name: 'iPhone 14',
  },
  'pixel-7': {
    width: '412px',
    height: '915px',
    borderRadius: '45px',
    notchWidth: '35%',
    notchHeight: '24px',
    name: 'Pixel 7',
  },
  'ipad-mini': {
    width: '768px',
    height: '1024px',
    borderRadius: '20px',
    hasHomeIndicator: true,
    name: 'iPad Mini',
  },
  'galaxy-fold': {
    width: '280px',
    height: '653px',
    borderRadius: '30px',
    name: 'Galaxy Fold',
  },
};

interface MobileFrameProps {
  children: ReactNode;
  deviceType?: DeviceType;
  onDeviceChange?: (device: DeviceType) => void;
}

export function MobileFrame({ 
  children, 
  deviceType = 'iphone-14',
  onDeviceChange 
}: MobileFrameProps) {
  const preset = devicePresets[deviceType];

  return (
    <div className="flex flex-col items-center justify-center p-4">
      <Card 
        className="relative border-[14px] border-black overflow-hidden shadow-xl bg-background transition-all duration-300"
        style={{
          width: preset.width,
          height: preset.height,
          borderRadius: preset.borderRadius,
        }}
      >
        {/* Notch */}
        {preset.notchWidth && (
          <div 
            className="absolute top-0 left-1/2 transform -translate-x-1/2 bg-black rounded-b-3xl z-[1]"
            style={{
              width: preset.notchWidth,
              height: preset.notchHeight,
            }}
          />
        )}

        {/* Content */}
        <div className="w-full h-full overflow-hidden relative flex">
          <div className="flex-1 relative">
            <div className="absolute inset-0 overflow-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
              {children}
            </div>
          </div>
          <div className="w-8 flex flex-col items-center absolute right-[-32px] h-full">
            <button 
              className="w-8 h-8 bg-gray-200 hover:bg-gray-300 flex items-center justify-center rounded-t-md"
              onClick={() => {
                const content = document.querySelector('.mobile-frame-content');
                if (content) {
                  content.scrollTop -= 200;
                }
              }}
            >
              ▲
            </button>
            <div className="flex-1 w-2 bg-gray-200 mx-auto"></div>
            <button 
              className="w-8 h-8 bg-gray-200 hover:bg-gray-300 flex items-center justify-center rounded-b-md"
              onClick={() => {
                const content = document.querySelector('.mobile-frame-content');
                if (content) {
                  content.scrollTop += 200;
                }
              }}
            >
              ▼
            </button>
          </div>
        </div>

        {/* Home Indicator */}
        {preset.hasHomeIndicator && (
          <div className="absolute bottom-2 left-1/2 transform -translate-x-1/2 w-32 h-1 bg-black rounded-full z-[1]" />
        )}
      </Card>
    </div>
  );
}