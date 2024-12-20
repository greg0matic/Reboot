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

function extractBubbleOptions(content: string): Array<{ label: string; value: string; style?: string }> {
  try {
    const lines = content.split('\n');
    const bubbles: Array<{ label: string; value: string; style?: string }> = [];

    for (const line of lines) {
      // Try to match bubble: "text" format first
      const bubbleMatch = line.match(/bubble:\s*"([^"]+)"/);
      if (bubbleMatch) {
        bubbles.push({
          label: bubbleMatch[1].trim(),
          value: bubbleMatch[1].trim(),
          style: 'default'
        });
        continue;
      }

      // Then try to find JSON objects
      try {
        if (line.includes('{"bubbles":')) {
          const jsonMatch = line.match(/\{"bubbles":[^\]]+\]/);
          if (jsonMatch) {
            const parsed = JSON.parse(jsonMatch[0]);
            if (Array.isArray(parsed.bubbles)) {
              parsed.bubbles.forEach((bubble: any) => {
                if (bubble.label && bubble.value) {
                  bubbles.push({
                    label: bubble.label.trim(),
                    value: bubble.value.trim(),
                    style: bubble.style || 'default'
                  });
                }
              });
            }
          }
        }
      } catch (err) {
        // Skip invalid JSON
      }
    }

    return bubbles;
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

  // Initialize component state
  useEffect(() => {
    setInitialized(true);
  }, []);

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
      const bubbleOptions = extractBubbleOptions(data.response);
      
      // Clean the content by removing bubble lines and JSON objects
      const cleanContent = data.response
        .split('\n')
        .filter(line => !line.includes('bubble:') && !line.includes('{"bubbles":'))
        .join('\n')
        .trim();

      console.log('Parsed response:', {
        content: cleanContent,
        bubbleOptions,
        originalResponse: data.response
      });

      // Add the message to chat history with options
      setChatHistory(prev => [...prev, {
        role: 'assistant',
        content: cleanContent,
        options: bubbleOptions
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

  // Remove loading state since it's handled by App.tsx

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