import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Send } from 'lucide-react';

interface Message {
  role: string;
  content: string;
}

interface ChatInterfaceProps {
  messages: Message[];
  onSendMessage: (message: string) => void;
}

export function ChatInterface({ messages, onSendMessage }: ChatInterfaceProps) {
  const [input, setInput] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim()) {
      onSendMessage(input);
      setInput('');
    }
  };

  return (
    <div className="flex flex-col h-full bg-background">
      <div className="flex-1 overflow-auto p-4">
        {messages.map((message, i) => (
          <div
            key={i}
            className={`py-8 first:pt-4 last:pb-4 ${
              message.role === 'assistant' ? 'bg-muted/50' : ''
            }`}
          >
            <div className="max-w-3xl mx-auto flex gap-4">
              <div className="w-6 h-6 rounded-full bg-primary flex-shrink-0" />
              <div className="flex-1 prose prose-sm">
                {message.content}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="border-t p-4">
        <form onSubmit={handleSubmit} className="max-w-3xl mx-auto">
          <div className="relative">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Message ChatGPT..."
              className="w-full resize-none bg-background rounded-lg border pl-4 pr-12 py-3 focus:outline-none focus:ring-2 focus:ring-primary"
              rows={1}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmit(e);
                }
              }}
            />
            <button 
              type="submit"
              className="absolute right-2 bottom-2.5 p-1 rounded-lg hover:bg-muted/50 transition-colors"
            >
              <Send className="h-5 w-5" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
