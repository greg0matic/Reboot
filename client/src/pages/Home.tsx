import { useState } from 'react';
import { ChatInterface, type Message } from '@/components/ChatInterface';
import { useToast } from '@/hooks/use-toast';
import { MobileFrame } from '@/components/MobileFrame';
import { Button } from '@/components/ui/button';
import { Download, RefreshCw, Settings } from 'lucide-react';

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const { toast } = useToast();

  const handleSendMessage = async (message: string) => {
    try {
      // Add user message
      const userMessage: Message = {
        role: 'user',
        content: message
      };

      setMessages(prev => [...prev, userMessage]);

      // Make API call to get response
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ message })
      });

      if (!response.ok) {
        throw new Error('Failed to get response');
      }

      const data = await response.json();

      // Add assistant message
      const assistantMessage: Message = {
        role: 'assistant',
        content: data.message,
        bubbles: data.bubbles || []
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      console.error('Error sending message:', error);
      toast({
        title: 'Error',
        description: 'Failed to send message. Please try again.',
        variant: 'destructive',
      });
    }
  };

  const handleClearChat = () => {
    console.log('Clearing chat history...');
    setMessages([]);
    toast({
      title: 'Success',
      description: 'Chat history cleared',
    });
  };

  const handleExportLogs = async () => {
    console.log('Exporting logs...');
    try {
      const response = await fetch('/api/logs/export');
      if (!response.ok) {
        throw new Error(`Failed to export logs: ${response.statusText}`);
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'chat-logs.txt';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      toast({
        title: 'Success',
        description: 'Logs exported successfully',
      });
    } catch (error) {
      console.error('Export error:', error);
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to export logs',
        variant: 'destructive',
      });
    }
  };

  const handleImportInstructions = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.txt,.json';
    input.onchange = async (event) => {
      const file = (event.target as HTMLInputElement).files?.[0];
      if (!file) {
        toast({
          title: 'Error',
          description: 'No file selected',
          variant: 'destructive',
        });
        return;
      }

      // Validate file size (max 1MB)
      if (file.size > 1024 * 1024) {
        toast({
          title: 'Error',
          description: 'File too large. Maximum size is 1MB',
          variant: 'destructive',
        });
        return;
      }

      try {
        const content = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = (e) => resolve(e.target?.result as string);
          reader.onerror = (e) => reject(e);
          reader.readAsText(file);
        });

        let instructions = '';

        // Try parsing as JSON first
        try {
          const jsonContent = JSON.parse(content);
          // Handle various JSON formats
          if (typeof jsonContent === 'string') {
            instructions = jsonContent;
          } else if (typeof jsonContent === 'object') {
            // Check common fields that might contain instructions
            instructions =
              jsonContent.instructions ||
              jsonContent.prompt ||
              jsonContent.content ||
              jsonContent.text ||
              jsonContent.message ||
              JSON.stringify(jsonContent, null, 2); // Fallback to formatted JSON
          }
        } catch {
          // If not JSON, use as plain text if it's not empty
          if (content.trim()) {
            instructions = content.trim();
          } else {
            throw new Error('File content is empty');
          }
        }

        if (!instructions) {
          throw new Error('Could not extract valid instructions from file');
        }

        // Apply instructions
        const response = await fetch('/api/instructions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ instructions }),
        });

        if (!response.ok) {
          throw new Error('Failed to apply imported instructions');
        }

        toast({
          title: 'Success',
          description: 'Instructions imported successfully',
        });
      } catch (error) {
        console.error('Import error:', error);
        toast({
          title: 'Error',
          description: error instanceof Error ? error.message : 'Failed to import instructions',
          variant: 'destructive',
        });
      }
    };
    input.click();
  };

  const handleResetApp = () => {
    console.log('Resetting app...');
    setMessages([]);
    toast({
      title: 'Success',
      description: 'App has been reset',
    });
  };

  const handleStart = async () => {
    console.log('Starting chat...');
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ message: '' })  // Empty message to initialize chat context
      });

      if (!response.ok) {
        throw new Error('Failed to initialize chat');
      }

      const data = await response.json();

      if (data.message) {
        setMessages([{
          role: 'assistant',
          content: data.message,
          bubbles: data.bubbles || []
        }]);
      }

      toast({
        title: 'Success',
        description: 'Chat initialized successfully',
      });
    } catch (error) {
      console.error('Start error:', error);
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to initialize chat',
        variant: 'destructive',
      });
    }
  };

  return (
    <div className="flex min-h-screen bg-gray-100">
      <div className="flex-1 flex items-center justify-center p-4">
        <MobileFrame
          onStart={handleStart}
          onImportInstructions={handleImportInstructions}
          onResetApp={handleResetApp}
          onResetChat={handleClearChat}
        >
          <ChatInterface 
            messages={messages}
            onSendMessage={handleSendMessage}
          />
        </MobileFrame>
      </div>
      <div className="w-64 bg-white border-l border-gray-200 p-4 flex flex-col gap-4">
        <Button 
          variant="outline" 
          className="w-full justify-start gap-2" 
          onClick={handleClearChat}
        >
          <RefreshCw className="h-4 w-4" />
          Clear Chat
        </Button>
        <Button 
          variant="outline" 
          className="w-full justify-start gap-2"
          onClick={handleExportLogs}
        >
          <Download className="h-4 w-4" />
          Export Logs
        </Button>
        <Button 
          variant="outline" 
          className="w-full justify-start gap-2"
          onClick={() => {
            toast({
              title: 'Info',
              description: 'Settings feature coming soon!',
            });
          }}
        >
          <Settings className="h-4 w-4" />
          Settings
        </Button>
      </div>
    </div>
  );
}