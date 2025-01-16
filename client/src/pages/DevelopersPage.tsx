import { ScrollArea } from '@/components/ui/scroll-area';
import backIcon from '../assets/noun-back-button-2916775.png';
import { Download, RefreshCw, RotateCcw } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface DevelopersPageProps {
  setCurrentScreen: (screen: 'plan' | 'goals' | 'meal' | 'my_meals' | 'tracking' | 'nutrition' | 'exercise' | 'status' | 'developers') => void;
}

export default function DevelopersPage({ setCurrentScreen }: DevelopersPageProps) {
  const { toast } = useToast();

  const handleResetApp = async () => {
    try {
      await fetch('/api/reset', { method: 'POST' });
      localStorage.clear();
      window.location.reload();
      toast({
        title: 'Success',
        description: 'App reset successfully'
      });
    } catch (error) {
      console.error('Reset app error:', error);
      toast({
        title: 'Error',
        description: 'Failed to reset app',
        variant: 'destructive'
      });
    }
  };

  const handleResetChat = async () => {
    try {
      await fetch('/api/chat/reset', { method: 'POST' });
      localStorage.removeItem('messages');
      window.location.reload();
      toast({
        title: 'Success',
        description: 'Chat reset successfully'
      });
    } catch (error) {
      console.error('Reset chat error:', error);
      toast({
        title: 'Error',
        description: 'Failed to reset chat',
        variant: 'destructive'
      });
    }
  };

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

      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'openai-logs.txt';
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
  return (
    <div className="h-full bg-[#F2F6FC] [background-image:radial-gradient(#E2E7F3_1.5px,transparent_1.5px)] [background-size:16px_16px]">
      <div className="px-4 pt-4">
        {/* Back Button */}
        <button 
          onClick={() => setCurrentScreen('status')}
          className="w-8 h-8 flex items-center justify-center mb-4"
        >
          <img src={backIcon} alt="Back" className="w-6 h-6" />
        </button>

        {/* Content */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-black">Developers</h1>
        </div>

        <ScrollArea className="h-[calc(100vh-180px)]">
          <div className="space-y-4">
            <div className="bg-white/80 backdrop-blur-sm shadow-lg rounded-lg p-4">
              <h2 className="text-xl font-semibold mb-2">Developer Controls</h2>
              <p className="text-gray-600 mb-4">Manage application state and data</p>
              <div className="space-y-3">
                <button 
                  onClick={handleResetApp}
                  className="w-full bg-black text-white py-2 px-4 rounded-lg hover:bg-gray-800 transition-colors flex items-center justify-center gap-2"
                >
                  <RotateCcw className="w-4 h-4" />
                  Reset App
                </button>
                <button 
                  onClick={handleResetChat}
                  className="w-full bg-black text-white py-2 px-4 rounded-lg hover:bg-gray-800 transition-colors flex items-center justify-center gap-2"
                >
                  <RefreshCw className="w-4 h-4" />
                  Reset Chat
                </button>
                <input
                type="file"
                id="instruction-file-input"
                accept=".txt,.json"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;

                  try {
                    const text = await file.text();
                    console.log('Importing instructions, file size:', text.length);
                    const response = await fetch('/api/chat/instructions', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ instructions: text }),
                    });

                    const data = await response.json();

                    if (!response.ok) {
                      console.error('Import failed:', data);
                      throw new Error(data.error || 'Failed to import instructions');
                    }

                    console.log('Import successful:', data);
                    toast({
                      title: 'Success',
                      description: 'Instructions imported successfully'
                    });
                  } catch (error) {
                    console.error('Failed to import instructions:', error);
                    toast({
                      title: 'Error',
                      description: 'Failed to import instructions',
                      variant: 'destructive'
                    });
                  }
                }}
              />
              <button 
                onClick={() => document.getElementById('instruction-file-input')?.click()}
                className="w-full bg-black text-white py-2 px-4 rounded-lg hover:bg-gray-800 transition-colors"
              >
                Import Instructions
              </button>
                <button
                  onClick={() => {
                    const fileInput = document.createElement('input');
                    fileInput.type = 'file';
                    fileInput.accept = '.json';
                    fileInput.click();
                  }}
                  className="w-full bg-black text-white py-2 px-4 rounded-lg hover:bg-gray-800 transition-colors"
                >
                  Import Data
                </button>
                <button
                  onClick={handleExportLogs}
                  className="w-full bg-black text-white py-2 px-4 rounded-lg hover:bg-gray-800 transition-colors flex items-center justify-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  Export Logs
                </button>
              </div>
            </div>
          </div>
        </ScrollArea>
      </div>
    </div>
  );
}