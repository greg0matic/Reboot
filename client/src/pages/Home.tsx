import { useState, useEffect } from 'react';
import { InstructionCollaborator } from '@/components/InstructionCollaborator';
import { ChatInterface } from '@/components/ChatInterface';
import { Save } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useMutation } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { SplitLayout } from '@/components/SplitLayout';
import { MobileFrame, type DeviceType, devicePresets } from '@/components/MobileFrame';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  options?: Array<{ label: string; value: string; }>;
}

function extractBubbleOptions(content: string): Array<{ label: string; value: string }> {
  try {
    const lastBraceIndex = content.lastIndexOf('{');
    if (lastBraceIndex === -1) return [];

    const potentialJson = content.slice(lastBraceIndex);
    const parsed = JSON.parse(potentialJson);
    
    if (!Array.isArray(parsed.bubbles)) return [];
    
    return parsed.bubbles
      .filter((bubble: any): bubble is { label: string; value: string; style?: string } => 
        typeof bubble === 'object' && 
        typeof bubble.label === 'string' && 
        typeof bubble.value === 'string'
      )
      .map(bubble => ({
        label: bubble.label.trim(),
        value: bubble.value.trim(),
        style: bubble.style || 'default'
      }));
  } catch (error) {
    console.warn('Failed to parse bubble options:', error);
    return [];
  }
}

export default function Home() {
  const [initialized, setInitialized] = useState(false);
  const [currentDevice, setCurrentDevice] = useState<DeviceType>('iphone-14');
  const [prompt, setPrompt] = useState('You are a helpful AI assistant.');
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  // Save template mutation
  const saveTemplate = useMutation({
    mutationFn: async () => {
      const response = await fetch('/api/templates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Custom Instructions',
          description: 'Saved custom instructions',
          content: prompt,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to save instructions');
      }

      return response.json();
    },
    onSuccess: () => {
      toast({
        title: 'Success',
        description: 'Instructions saved successfully',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  // Session initialization
  useEffect(() => {
    const MAX_RETRIES = 3;
    const RETRY_DELAY = 1000;

    const checkSession = async (retryCount = 0) => {
      try {
        const response = await fetch('/api/session/status');
        if (!response.ok) {
          throw new Error(`Session status check failed: ${response.status}`);
        }

        const data = await response.json();
        console.log('Session status:', data);
        
        if (!data.active || !data.hasContext) {
          console.log('Initializing new session...');
          const resetResponse = await fetch('/api/reset', { 
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
          });
          
          if (!resetResponse.ok) {
            throw new Error('Failed to initialize session');
          }

          // Verify session initialization
          const verifyResponse = await fetch('/api/session/status');
          const verifyData = await verifyResponse.json();
          
          if (!verifyData.active) {
            throw new Error('Session initialization failed');
          }
        }
        
        setInitialized(true);
      } catch (error) {
        console.error('Session check error:', error);
        
        if (retryCount < MAX_RETRIES) {
          console.log(`Retrying session check (${retryCount + 1}/${MAX_RETRIES})...`);
          setTimeout(() => checkSession(retryCount + 1), RETRY_DELAY);
        } else {
          console.error('Max retries reached for session check');
          toast({
            title: 'Session Error',
            description: 'Failed to initialize session. Please refresh the page.',
            variant: 'destructive'
          });
          setInitialized(true);
        }
      }
    };

    checkSession();
  }, [toast]);

  const handleSendMessage = async (message: string) => {
    if (!message.trim() || isLoading) return;
    
    setIsLoading(true);
    setChatHistory(prev => [...prev, { role: 'user', content: message }]);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, message }),
      });

      if (!response.ok) {
        throw new Error(`API error: ${response.status}`);
      }

      const data = await response.json();
      
      // Extract bubble options and clean content
      let cleanContent = data.response;
      let options = [];
      
      const matches = data.response.match(/(.*?)(\{.*\})\s*$/s);
      if (matches) {
        try {
          const [_, messageContent, jsonStr] = matches;
          const parsed = JSON.parse(jsonStr);
          if (parsed.bubbles && Array.isArray(parsed.bubbles)) {
            options = parsed.bubbles;
            cleanContent = messageContent.trim();
          }
        } catch (e) {
          console.warn('Failed to parse bubble options:', e);
        }
      }

      setChatHistory(prev => [...prev, {
        role: 'assistant',
        content: cleanContent,
        options: options.length > 0 ? options : undefined
      }]);
    } catch (error: any) {
      console.error('Chat error:', error);
      
      const errorMessage = error.name === 'AbortError'
        ? 'Request timeout. Please try a shorter message.'
        : 'Failed to connect to AI assistant. Please try again.';

      setChatHistory(prev => [...prev, { 
        role: 'assistant', 
        content: errorMessage 
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  if (!initialized) {
    return (
      <div className="h-screen w-full bg-[#343541] flex items-center justify-center">
        <div className="animate-pulse text-white">Loading...</div>
      </div>
    );
  }

  const handleReset = async () => {
    try {
      const response = await fetch('/api/reset', {
        method: 'POST',
      });
      if (!response.ok) {
        throw new Error('Failed to reset application');
      }
      setPrompt('You are a helpful AI assistant.');
      setChatHistory([]);
      toast({
        title: 'Success',
        description: 'Application has been reset successfully',
      });
    } catch (error) {
      console.error('Reset error:', error);
      toast({
        title: 'Error',
        description: 'Failed to reset application',
        variant: 'destructive',
      });
    }
  };

  const handleClearChat = () => {
    setChatHistory([]);
    toast({
      title: 'Chat Reset',
      description: 'The chat history has been cleared',
    });
  };

  return (
    <div className="h-screen w-full bg-[#343541]">
      <SplitLayout>
        <div className="h-full overflow-hidden flex items-center justify-center bg-gray-100">
          <MobileFrame deviceType={currentDevice}>
            <ChatInterface
              messages={chatHistory}
              onSendMessage={handleSendMessage}
            />
          </MobileFrame>
        </div>
        <div className="h-full flex flex-col bg-[#202123] border-l border-[#2A2B32]">
          <div className="p-4 border-b border-[#2A2B32] flex items-center gap-4">
            <div className="flex gap-4 items-center">
              <Select
                value={currentDevice}
                onValueChange={(value) => setCurrentDevice(value as DeviceType)}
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
              <Button
                variant="destructive"
                size="sm"
                onClick={handleReset}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-4 w-4 mr-2"
                >
                  <path d="M21 12a9 9 0 0 0-9-9" />
                  <path d="M3 12a9 9 0 0 1 9-9" />
                  <path d="m17 3-5 5" />
                  <path d="m7 21 5-5" />
                  <path d="M21 12a9 9 0 0 1-9 9" />
                  <path d="M3 12a9 9 0 0 0 9 9" />
                </svg>
                Reset App
              </Button>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleClearChat}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-4 w-4 mr-2"
              >
                <path d="M21 12a9 9 0 0 1-9 9" />
                <path d="M3 12a9 9 0 0 1 9-9" />
                <path d="m17 21-5-5" />
                <path d="m7 3 5 5" />
              </svg>
              Reset Chat
            </Button>
          </div>
          <div className="flex-1">
            <InstructionCollaborator
              currentInstructions={prompt}
              onSaveInstructions={setPrompt}
            />
          </div>
          <div className="h-[60px] grid grid-cols-3 border-t border-[#2A2B32]">
            <button
              onClick={async () => {
                try {
                  const response = await fetch('/api/templates', {
                    method: 'DELETE',
                  });
                  if (response.ok) {
                    setPrompt('You are a helpful AI assistant.');
                    toast({
                      title: 'Success',
                      description: 'All custom templates deleted successfully',
                    });
                  } else {
                    throw new Error('Failed to delete templates');
                  }
                } catch (error) {
                  toast({
                    title: 'Error',
                    description: 'Failed to delete templates',
                    variant: 'destructive',
                  });
                }
              }}
              className="flex items-center justify-center gap-2 text-gray-300 hover:bg-[#2A2B32] transition-colors border-r border-[#2A2B32]"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-4 w-4"
              >
                <path d="M3 6h18" />
                <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                <line x1="10" y1="11" x2="10" y2="17" />
                <line x1="14" y1="11" x2="14" y2="17" />
              </svg>
              Delete All
            </button>
            <button 
              onClick={() => saveTemplate.mutate()}
              className="flex items-center justify-center gap-2 text-gray-300 hover:bg-[#2A2B32] transition-colors border-r border-[#2A2B32]"
            >
              <Save className="h-4 w-4" />
              Save
            </button>
            <button
              onClick={() => {
                const exportData = {
                  instructions: prompt,
                  history: chatHistory,
                  exportDate: new Date().toISOString()
                };
                const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `prompt-export-${new Date().toLocaleDateString().replace(/\//g, '-')}.json`;
                document.body.appendChild(a);
                a.click();
                window.URL.revokeObjectURL(url);
                document.body.removeChild(a);
                toast({
                  title: 'Success',
                  description: 'Prompt and chat history exported successfully',
                });
              }}
              className="flex items-center justify-center gap-2 text-gray-300 hover:bg-[#2A2B32] transition-colors"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-4 w-4"
              >
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              Export
            </button>
          </div>
        </div>
      </SplitLayout>
    </div>
  );
}
