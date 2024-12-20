import { useState } from 'react';
import { InstructionCollaborator } from '@/components/InstructionCollaborator';
import { ChatInterface } from '@/components/ChatInterface';
import { Save } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useMutation } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import CodeMirror from '@uiw/react-codemirror';
import { markdown } from '@codemirror/lang-markdown';
import { vscodeDark } from '@uiw/codemirror-theme-vscode';
import { SplitLayout } from '@/components/SplitLayout';
import { MobileFrame, type DeviceType, devicePresets } from '@/components/MobileFrame';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function Home() {
  const [prompt, setPrompt] = useState(`You are a helpful AI assistant.`);
  const [chatHistory, setChatHistory] = useState<Array<{
    role: 'user' | 'assistant';
    content: string;
    options?: Array<{ label: string; value: string; }>;
  }>>([]);
  const [currentDevice, setCurrentDevice] = useState<DeviceType>('iphone-14');
  const { toast } = useToast();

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

  const handleSendMessage = async (message: string) => {
    setChatHistory(prev => [...prev, { role: 'user' as const, content: message }]);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, message }),
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('API error:', response.status, errorText);
        setChatHistory(prev => [...prev, { 
          role: 'assistant', 
          content: `Error: Failed to get response from AI assistant. Status: ${response.status}` 
        }]);
        return;
      }

      const data = await response.json();
      let responseMessage = { 
        role: 'assistant' as const, 
        content: data.response 
      };

      // Enhanced context-aware option detection
      const lowerResponse = data.response.toLowerCase();
      const lowerMessage = message.toLowerCase();
      
      // Check if the response contains a question
      const questionMatch = data.response.match(/(?:\?|(?:could you|can you|please|would you).+?)\s*$/i);
      const hasQuestion = !!questionMatch;
      
      // Enhanced option detection and processing
      const optionPatterns = [
        // Direct questions with options
        {
          pattern: /(?:would you like|do you prefer|which|what|how about|click|select|choose from)\s+(?:a\s+)?([^?.]+?)(?:\sor\s|\?)/gi,
          process: (match: string) => {
            const options = match.split(/\s+or\s+|\s*,\s*/).map(opt => opt.trim());
            return options.filter(opt => opt.length > 0 && !opt.match(/^(would|do|you|like|prefer|which|what|how|about|click|select|choose|from)$/i));
          }
        },
        // Lists with numbers, bullets, or dashes
        {
          pattern: /(?:^|\n)(?:\d+\.|•|-)\s+([^\n]+)/g,
          process: (match: string) => match.replace(/^\d+\.|•|-\s+/, '').trim()
        },
        // Options in quotes, brackets, or special formatting
        {
          pattern: /["'\[\(「]([^\]"\)\n」]+)["'\]\)」]/g,
          process: (match: string) => match.replace(/["'\[\(\]\)「」]/g, '').trim()
        },
        // Explicit bubble options
        {
          pattern: /\[([^\]]+)\]/g,
          process: (match: string) => match.replace(/[\[\]]/g, '').trim()
        },
        // Colon-separated options
        {
          pattern: /(?:options|choices|bubbles):\s*([^.!?\n]+)/gi,
          process: (match: string) => match.split(/\s*[,;]\s*/).map(opt => opt.trim())
        },
      ];

      // Special cases for common interaction patterns
      const specialPatterns = {
        confirmation: {
          trigger: ['yes', 'no', 'confirm', 'agree', 'disagree'],
          options: [
            { label: 'Yes', value: 'Yes' },
            { label: 'No', value: 'No' }
          ]
        },
        size: {
          trigger: ['size', 'dimension', 'how big', 'how small'],
          options: [
            { label: 'Small', value: 'Small' },
            { label: 'Medium', value: 'Medium' },
            { label: 'Large', value: 'Large' }
          ]
        },
        preference: {
          trigger: ['prefer', 'choice', 'select', 'choose', 'options', 'would you like', 'which', 'what', 'how about', 'or', '/', 'bubble', 'click'],
          processResponse: true
        },
        // Add more explicit bubble detection
        bubbles: {
          trigger: ['Here are your options', 'You can choose', 'Select from', 'Pick one', 'Choose from', 'Click'],
          processResponse: true
        }
      };

      // Debug logging for option detection
      console.log('Analyzing response for options:', {
        hasQuestion: hasQuestion,
        responseContent: data.response,
        detectedTriggers: Object.entries(specialPatterns)
          .filter(([_, pattern]) => 
            pattern.trigger.some(t => 
              data.response.toLowerCase().includes(t.toLowerCase()) || 
              message.toLowerCase().includes(t.toLowerCase())
            )
          )
          .map(([key]) => key)
      });

      // Check for special patterns first
      const specialCase = Object.entries(specialPatterns).find(([_, pattern]) => 
        pattern.trigger.some(t => lowerResponse.includes(t) || lowerMessage.includes(t))
      );

      if (specialCase) {
        const [caseType, pattern] = specialCase;
        if (pattern.options) {
          responseMessage.options = pattern.options;
        } else if (pattern.processResponse) {
          const options: Array<{ label: string; value: string }> = [];
          
          // Process the response using all patterns
          for (const { pattern: regex, process } of optionPatterns) {
            const matches = Array.from(data.response.matchAll(regex));
            matches.forEach(match => {
              const processed = process(match[0]);
              // Handle both single items and arrays of items
              const items = Array.isArray(processed) ? processed : [processed];
              items.forEach(item => {
                if (item && !options.some(opt => opt.value === item)) {
                  options.push({ label: item, value: item });
                }
              });
            });
          }

          if (options.length > 0) {
            responseMessage.options = options;
          }
        }
      }
      
      setChatHistory(prev => [...prev, responseMessage]);
    } catch (error: any) {
      console.error('Failed to get response:', error);
      const errorMessage = error.name === 'AbortError' 
        ? 'The request took too long. Please try a shorter message.'
        : 'Error: Failed to connect to the AI assistant. Please try again.';
      
      setChatHistory(prev => [...prev, { 
        role: 'assistant', 
        content: errorMessage
      }]);
    }
  };

  return (
    <div className="h-screen w-full bg-[#343541]">
      <SplitLayout>
        <div className="h-full overflow-hidden flex items-center justify-center bg-gray-100">
          <MobileFrame
            deviceType={currentDevice}
            onDeviceChange={setCurrentDevice}
          >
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
                onClick={async () => {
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
                }}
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
              onClick={() => {
                setChatHistory([]);
                toast({
                  title: 'Chat Reset',
                  description: 'The chat history has been cleared',
                });
              }}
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