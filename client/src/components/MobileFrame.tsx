import { ReactNode } from 'react';
import { Card } from '@/components/ui/card';
import { ChevronUp, ChevronDown, ChevronLeft, ChevronRight, Volume2, Lock, Upload, RotateCcw, RefreshCw, Download, PlayCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { InstructionImporter } from '@/components/InstructionImporter';
import { useToast } from '@/hooks/use-toast';
import { Link } from 'wouter';
import { useQueryClient } from '@tanstack/react-query'; // Added import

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
  onImportInstructions?: (instructions: string) => void; // Updated type
  onResetApp?: () => void;
  onResetChat?: () => void;
  onStart?: () => void;
  onPageChange?: (direction: 'prev' | 'next') => void;
}

export function MobileFrame({ 
  children, 
  deviceType = 'iphone-14',
  onDeviceChange,
  onImportInstructions,
  onResetApp,
  onResetChat,
  onStart,
  onPageChange
}: MobileFrameProps) {
  const preset = devicePresets[deviceType];
  const { toast } = useToast();
  const queryClient = useQueryClient(); // Added useQueryClient hook

  const handleExportLogs = async () => {
    try {
      const response = await fetch('/api/logs/export');
      if (!response.ok) {
        throw new Error(`Failed to export logs: ${response.statusText}`);
      }

      const blob = await response.blob();
      if (blob.size === 0) {
        throw new Error('No log data available');
      }

      const contentDisposition = response.headers.get('content-disposition');
      const filename = contentDisposition?.split('filename=')[1] || 'openai-logs.txt';

      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      toast({
        title: 'Success',
        description: 'Logs exported successfully',
      });
    } catch (error) {
      console.error('Export logs error:', error);
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to export logs',
        variant: 'destructive',
      });
    }
  };

  const handleImportInstructions = (instructions: string) => {
    // Handle successful import
    queryClient.invalidateQueries({ queryKey: ['/api/chat'] });
    queryClient.invalidateQueries({ queryKey: ['/api/chat/instructions'] });
  };


  return (
    <div className="flex items-center justify-center p-4">
      <div className="relative flex items-start gap-6">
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

        {/* Right Side Panel */}
        <div className="flex flex-col items-start gap-4">
          {/* Device Info */}
          <div className="w-40 p-4 bg-white rounded-lg shadow-md">
            <p className="text-sm font-medium text-gray-700">{preset.name}</p>
            <div className="flex items-center gap-2 mt-2">
              <Volume2 className="w-4 h-4 text-gray-500" />
              <Lock className="w-4 h-4 text-gray-500" />
            </div>
          </div>

          {/* Scroll Controls */}
          <div className="flex flex-col items-center gap-4 bg-white p-4 rounded-lg shadow-md w-40">
            <button 
              className="w-10 h-10 bg-white hover:bg-gray-50 flex items-center justify-center rounded-lg shadow-sm border border-gray-200 cursor-pointer text-gray-700 hover:text-gray-900 transition-colors"
              onClick={() => {
                const content = document.querySelector('.mobile-frame-content');
                if (content) {
                  content.scrollTop -= 100;
                }
              }}
            >
              <ChevronUp className="w-6 h-6" />
            </button>

            <div className="w-2 h-32 bg-gray-200 rounded-full"/>

            <button 
              className="w-10 h-10 bg-white hover:bg-gray-50 flex items-center justify-center rounded-lg shadow-sm border border-gray-200 cursor-pointer text-gray-700 hover:text-gray-900 transition-colors"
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

          {/* Horizontal Swipe Controls */}
          <div className="flex items-center gap-4 bg-white p-4 rounded-lg shadow-md w-40 mt-4">
            <button 
              className="w-10 h-10 bg-white hover:bg-gray-50 flex items-center justify-center rounded-lg shadow-sm border border-gray-200 cursor-pointer text-gray-700 hover:text-gray-900 transition-colors"
              onClick={() => onPageChange?.('prev')}
            >
              <ChevronLeft className="w-6 h-6" />
            </button>

            <div className="w-32 h-2 bg-gray-200 rounded-full"/>

            <button 
              className="w-10 h-10 bg-white hover:bg-gray-50 flex items-center justify-center rounded-lg shadow-sm border border-gray-200 cursor-pointer text-gray-700 hover:text-gray-900 transition-colors"
              onClick={() => onPageChange?.('next')}
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col gap-2 w-40">
            <Button
              variant="outline"
              className="w-full justify-start"
              onClick={onStart}
            >
              <PlayCircle className="w-4 h-4 mr-2" />
              Start
            </Button>

            {/* Instruction Importer */}
            <InstructionImporter onImportSuccess={handleImportInstructions} />

            <Button
              variant="outline"
              className="w-full justify-start"
              onClick={onResetApp}
            >
              <RotateCcw className="w-4 h-4 mr-2" />
              Reset App
            </Button>

            <Button
              variant="outline"
              className="w-full justify-start"
              onClick={onResetChat}
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Reset Chat
            </Button>

            <Button
              variant="outline"
              className="w-full justify-start"
              onClick={handleExportLogs}
            >
              <Download className="w-4 h-4 mr-2" />
              Export Logs
            </Button>
            <Button
              onClick={() => {
                const fileInput = document.createElement('input');
                fileInput.type = 'file';
                fileInput.accept = '.json';
                fileInput.onchange = async (e) => {
                  const file = (e.target as HTMLInputElement).files?.[0];
                  if (file) {
                    const reader = new FileReader();
                    reader.onload = async (e) => {
                      const text = e.target?.result as string;
                      try {
                        const response = await fetch('/api/import', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: text
                        });
                        if (!response.ok) throw new Error('Import failed');
                        alert('Import successful');
                      } catch (err) {
                        alert('Import failed: ' + err);
                      }
                    };
                    reader.readAsText(file);
                  }
                };
                fileInput.click();
              }}
              className="w-full justify-start"
              variant="outline"
            >
              <Upload className="w-4 h-4 mr-2" />
              Import Data
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}