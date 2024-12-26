import { ReactNode } from 'react';
import { Card } from '@/components/ui/card';
import { ChevronUp, ChevronDown, Volume2, Lock } from 'lucide-react';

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
        {/* Side Buttons - Left */}
        <div className="absolute -left-3 top-24 flex flex-col gap-6">
          {/* Volume Up */}
          <div className="w-1 h-16 bg-black rounded-l-lg shadow-inner" />
          {/* Volume Down */}
          <div className="w-1 h-16 bg-black rounded-l-lg shadow-inner" />
        </div>

        {/* Power Button - Right */}
        <div className="absolute -right-3 top-32">
          <div className="w-1 h-16 bg-black rounded-r-lg shadow-inner" />
        </div>

        {/* Phone Frame */}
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
          <div 
            className="w-full h-full overflow-hidden [&::-webkit-scrollbar]:hidden"
            style={{
              width: `calc(${preset.width} - 28px)`,
              height: `calc(${preset.height} - 28px)`,
            }}
          >
            {children}
          </div>

          {/* Home Indicator */}
          {preset.hasHomeIndicator && (
            <div className="absolute bottom-1 left-1/2 transform -translate-x-1/2 w-32 h-1 bg-black rounded-full opacity-20" />
          )}
        </Card>

        {/* Scroll Controls - Right Side */}
        <div className="ml-6 h-[calc(100%-28px)] flex flex-col items-center justify-between">
          {/* Device Info */}
          <div className="w-36 p-3 bg-white rounded-lg shadow-md mb-4">
            <p className="text-sm font-medium text-gray-700">{preset.name}</p>
            <div className="flex items-center gap-2 mt-2">
              <Volume2 className="w-4 h-4 text-gray-500" />
              <Lock className="w-4 h-4 text-gray-500" />
            </div>
          </div>

          {/* Scroll Controls */}
          <div className="flex flex-col gap-4">
            <button 
              className="w-10 h-10 bg-white hover:bg-gray-50 flex items-center justify-center rounded-lg shadow-md cursor-pointer text-gray-700 hover:text-gray-900 transition-colors"
              onClick={() => {
                const content = document.querySelector('.mobile-frame-content');
                if (content) {
                  content.scrollTop -= 100;
                }
              }}
            >
              <ChevronUp className="w-6 h-6" />
            </button>

            <div className="w-2 h-32 bg-gray-200 mx-auto rounded-full"/>

            <button 
              className="w-10 h-10 bg-white hover:bg-gray-50 flex items-center justify-center rounded-lg shadow-md cursor-pointer text-gray-700 hover:text-gray-900 transition-colors"
              onClick={() => {
                const content = document.querySelector('.mobile-frame-content');
                if (content) {
                  content.scrollTop += 100;
                }
              }}
            >
              <ChevronDown className="w-6 h-6" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}