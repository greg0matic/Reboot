import { useState } from 'react';
import { ChatInterface, type Message } from '@/components/ChatInterface';
import { useToast } from '@/hooks/use-toast';
import { MobileFrame } from '@/components/MobileFrame';
import { Button } from '@/components/ui/button';
import { Download, RefreshCw, Settings } from 'lucide-react';
import { InstructionCollaborator } from '@/components/InstructionCollaborator';

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [showInstructionCollaborator, setShowInstructionCollaborator] = useState(false);
  const [currentInstructions, setCurrentInstructions] = useState('');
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
    console.log('Opening instruction collaborator...');
    setShowInstructionCollaborator(true);
  };

  const handleSaveInstructions = async (instructions: string) => {
    try {
      const response = await fetch('/api/instructions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ instructions })
      });

      if (!response.ok) {
        throw new Error('Failed to save instructions');
      }

      setCurrentInstructions(instructions);
      setShowInstructionCollaborator(false);
      toast({
        title: 'Success',
        description: 'Instructions saved successfully',
      });
    } catch (error) {
      console.error('Save instructions error:', error);
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to save instructions',
        variant: 'destructive',
      });
    }
  };

  const handleResetApp = () => {
    console.log('Resetting app...');
    setMessages([]);
    setCurrentInstructions('');
    toast({
      title: 'Success',
      description: 'App has been reset',
    });
  };

  const handleStart = () => {
    console.log('Starting chat...');
    toast({
      title: 'Info',
      description: 'Chat started!',
    });
  };

  return (
    <div className="flex min-h-screen bg-gray-100">
      <div className="flex-1 flex items-center justify-center p-4">
        {showInstructionCollaborator ? (
          <div className="w-full max-w-3xl bg-white rounded-lg shadow-lg overflow-hidden">
            <InstructionCollaborator
              onSaveInstructions={handleSaveInstructions}
              currentInstructions={currentInstructions}
            />
          </div>
        ) : (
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
        )}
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