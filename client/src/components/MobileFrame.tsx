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
    <div className="flex items-center justify-center p-4">
      <div className="relative flex items-start">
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

          {/* Content Container */}
          <div className="w-full h-full overflow-hidden">
            <div 
              className="h-full overflow-hidden mobile-frame-content"
              style={{
                width: `calc(${preset.width} - 28px)`, // Account for border
                height: `calc(${preset.height} - 28px)`, // Account for border
              }}
            >
              {children}
            </div>
          </div>
        </Card>
        
        {/* Scroll Controls - Outside the frame */}
        <div className="ml-2 h-[calc(100%-28px)] flex flex-col items-center justify-between">
          <button 
            className="w-8 h-8 bg-gray-200 hover:bg-gray-300 flex items-center justify-center rounded-t-md shadow-md cursor-pointer"
            onClick={() => {
              const content = document.querySelector('.mobile-frame-content');
              if (content) {
                content.scrollTop -= 100;
              }
            }}
          >
            ▲
          </button>
          <div className="flex-1 w-2 bg-gray-200 mx-auto my-2 rounded-full"/>
          <button 
            className="w-8 h-8 bg-gray-200 hover:bg-gray-300 flex items-center justify-center rounded-b-md shadow-md cursor-pointer"
            onClick={() => {
              const content = document.querySelector('.mobile-frame-content');
              if (content) {
                content.scrollTop += 100;
              }
            }}
          >
            ▼
          </button>
        </div>
      </div>
    </div>
  );
}
