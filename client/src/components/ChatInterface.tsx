import { useState, useRef, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Send } from 'lucide-react';

interface ResponseOption {
  label: string;
  value: string;
}

interface Message {
  role: 'user' | 'assistant';
  content: string;
  options?: ResponseOption[];
}

interface ChatInterfaceProps {
  messages: Message[];
  onSendMessage: (message: string) => void;
}

export function ChatInterface({ messages, onSendMessage }: ChatInterfaceProps) {
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim()) {
      setIsLoading(true);
      try {
        await onSendMessage(input);
      } finally {
        setIsLoading(false);
      }
      setInput('');
    }
  };

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  return (
    <div className="flex flex-col h-full bg-white">
      <div className="flex-1 overflow-y-auto mobile-frame-content [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-thumb]:bg-gray-300/50 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-track]:bg-transparent">
        <div className="min-h-full bg-white space-y-2">
          {messages.map((message, i) => (
            <div key={i}>
              <div
                className={`${
                  message.role === 'assistant' ? 'bg-gray-50' : ''
                }`}
              >
                <div className="max-w-3xl mx-auto px-4 py-2">
                  <div className={`flex gap-4 ${message.role === 'assistant' ? 'text-gray-800' : 'text-gray-900'}`}>
                    <div className={`w-8 h-8 rounded-sm flex items-center justify-center flex-shrink-0 text-gray-100 ${
                      message.role === 'assistant' ? 'bg-teal-500' : 'bg-[#8C77EC]'
                    }`}>
                      {message.role === 'assistant' ? 'AL' : 'You'}
                    </div>
                    <div className="flex-1 whitespace-pre-wrap break-words">
                      <div className="prose prose-p:leading-relaxed prose-pre:bg-gray-100 max-w-none">
                        {message.content}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              {message.role === 'assistant' && message.options && (
                <div className="max-w-3xl mx-auto px-4 py-2">
                  <div className="pl-12">
                    <div className="space-y-2">
                      {message.options.map((option, index) => (
                        <button
                          key={index}
                          onClick={() => onSendMessage(option.value)}
                          className="w-full text-left px-4 py-2 bg-gray-100 hover:bg-gray-200 active:bg-gray-300 rounded-lg text-sm text-gray-700 transition-colors shadow-sm border border-gray-200 hover:border-gray-300 active:border-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-300 focus:ring-opacity-50"
                        >
                          {option.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>
      </div>

      <div className="border-t border-[#2A2B32] px-4 py-3">
        <form onSubmit={handleSubmit}>
          <div className="relative">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Send a message..."
              className="w-full resize-none bg-[#40414F] rounded-lg pl-4 pr-12 py-3 focus:outline-none border-0 text-gray-100 placeholder-gray-500"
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
              disabled={isLoading}
              className="absolute right-2 bottom-2.5 p-1.5 rounded-lg hover:bg-[#2A2B32] transition-colors text-gray-400 hover:text-gray-300 disabled:opacity-50"
            >
              {isLoading ? (
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-gray-400 border-t-transparent" />
              ) : (
                <Send className="h-5 w-5" />
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}