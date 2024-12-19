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

const devicePresets: Record<DeviceType, DevicePreset> = {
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
    <div className="flex flex-col items-center justify-center gap-4 p-4">
      <Select
        value={deviceType}
        onValueChange={(value) => onDeviceChange?.(value as DeviceType)}
      >
        <SelectTrigger className="w-[180px]">
          <SelectValue placeholder="Select device" />
        </SelectTrigger>
        <SelectContent>
          {Object.entries(devicePresets).map(([key, preset]) => (
            <SelectItem key={key} value={key}>
              {preset.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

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
        <div className="w-full h-full overflow-hidden relative">
          <div className="absolute inset-0 overflow-auto">
            {children}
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
