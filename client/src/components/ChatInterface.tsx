import { useState, useRef, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Send } from 'lucide-react';

interface ResponseOption {
  label: string;
  value: string;
  style?: 'default' | string;
}

interface Message {
  role: 'user' | 'assistant';
  content: string;
  options?: ResponseOption[];
}

interface ChatInterfaceProps {
  messages: Message[];
  onSendMessage: (message: string) => Promise<void>;
}

// Pastel color combinations for the interactive bubbles
const BUBBLE_COLORS = [
  'from-[#D9EDE3] to-[#C9E3D7]',
  'from-[#EBDFD2] to-[#E0D0C0]',
  'from-[#D1E7F7] to-[#C0DCEF]'
];

export function ChatInterface({ messages, onSendMessage }: ChatInterfaceProps) {
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    setIsLoading(true);
    setInput('');

    try {
      await onSendMessage(input);
    } catch (error) {
      console.error('Failed to send message:', error);
      setInput(input);
    } finally {
      setIsLoading(false);
    }
  };

  const handleOptionClick = async (optionValue: string) => {
    if (isLoading) return;

    setIsLoading(true);
    try {
      await onSendMessage(optionValue);
    } catch (error) {
      console.error('Failed to send option:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#F2F6FC] [background-image:radial-gradient(#E2E7F3_1.5px,transparent_1.5px)] [background-size:16px_16px]">
      {/* Top tracking frame */}
      <div className="bg-white h-[90px] px-4 pt-6 shadow-sm flex items-center gap-4">
        {/* Icon */}
        <div className="h-12 w-12 flex items-center justify-center flex-shrink-0">
          <svg
            viewBox="0 0 24 24"
            width="40"
            height="40"
            fill="currentColor"
            className="text-gray-900"
          >
            <circle cx="12" cy="12" r="11" fill="currentColor" fillOpacity="0.1" stroke="currentColor" strokeWidth="1"/>
            <path 
              d="M7 5v8c0 .5.5 1 1 1h2c.5 0 1-.5 1-1V5M7 5h4M9 5v8" 
              stroke="currentColor" 
              strokeWidth="1.5" 
              strokeLinecap="round" 
              strokeLinejoin="round"
              fill="none"
            />
            <path 
              d="M13 5l4 8M17 5l-4 8" 
              stroke="currentColor" 
              strokeWidth="1.5" 
              strokeLinecap="round" 
              strokeLinejoin="round"
              fill="none"
            />
          </svg>
        </div>

        {/* Metrics */}
        <div className="flex-1 grid grid-cols-4 gap-2">
          {/* Calories */}
          <div className="flex flex-col items-center justify-center">
            <span className="text-2xl font-bold text-gray-900">540</span>
            <span className="text-xs text-gray-600">calories</span>
          </div>
          {/* Fat */}
          <div className="flex flex-col items-center justify-center">
            <span className="text-2xl font-bold text-gray-900">90</span>
            <span className="text-xs text-gray-600">g fat</span>
          </div>
          {/* Protein */}
          <div className="flex flex-col items-center justify-center">
            <span className="text-2xl font-bold text-gray-900">30</span>
            <span className="text-xs text-gray-600">g protein</span>
          </div>
          {/* Carbs */}
          <div className="flex flex-col items-center justify-center">
            <span className="text-2xl font-bold text-gray-900">100</span>
            <span className="text-xs text-gray-600">g carbs</span>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto mobile-frame-content [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-thumb]:bg-gray-300/50 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-track]:bg-transparent">
        <div className="min-h-full space-y-2 p-2">
          {messages.map((message, i) => {
            const cleanContent = message.content
              .split('\n')
              .filter(line => !line.trim().startsWith('{') && line.trim())
              .join('\n')
              .trim();

            return (
              <div key={i} className={`flex flex-col ${message.role === 'user' ? 'items-end' : 'items-start'}`}>
                <div className={`flex flex-col ${
                    message.role === 'user' ? 'items-end max-w-[85%]' : 'items-start w-[95%]'
                  }`}>
                  <div className={`rounded-xl px-4 py-2.5 ${
                      message.role === 'user'
                        ? 'bg-gradient-to-r from-blue-400 to-blue-500 text-white'
                        : 'bg-white shadow-sm'
                    }`}>
                    <span className={`text-xs font-medium block mb-1 ${
                        message.role === 'assistant' ? 'text-teal-600' : 'text-white/90'
                      }`}>
                      {message.role === 'assistant' ? 'AL' : 'You'}
                    </span>
                    <div className={`whitespace-pre-wrap ${message.role === 'assistant' ? 'text-gray-900' : ''}`}>
                      {cleanContent}
                    </div>
                  </div>
                </div>
                {message.role === 'assistant' && message.options && message.options.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-2 justify-end w-full">
                    {message.options.map((option, index) => (
                      <button
                        key={index}
                        onClick={() => handleOptionClick(option.value)}
                        disabled={isLoading}
                        className={`
                          group relative inline-flex items-center 
                          px-4 py-2
                          bg-gradient-to-r ${BUBBLE_COLORS[index % BUBBLE_COLORS.length]}
                          hover:brightness-105 active:brightness-95
                          text-sm text-gray-900 
                          rounded-xl transition-all duration-200 
                          border border-transparent
                          shadow-sm hover:shadow-lg 
                          focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-blue-400 
                          transform hover:-translate-y-0.5 active:translate-y-0
                          cursor-pointer select-none
                          disabled:opacity-50 disabled:cursor-not-allowed
                          disabled:hover:transform-none disabled:hover:shadow-sm
                          ${option.style === 'highlight' ? 'animate-pulse' : ''}
                        `}
                      >
                        <span className="relative">
                          {option.label}
                        </span>
                        <span className="absolute inset-0 rounded-xl bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>
      </div>

      <div className="p-2">
        <form onSubmit={handleSubmit}>
          <div className="relative">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Send a message..."
              className="w-full resize-none bg-white rounded-lg pl-4 pr-12 py-3 focus:outline-none border-0 text-gray-900 placeholder-gray-500"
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
              className="absolute right-2 bottom-2.5 p-1.5 rounded-lg hover:bg-gray-100 transition-colors text-gray-900 hover:text-gray-700 disabled:opacity-50"
            >
              {isLoading ? (
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-gray-900 border-t-transparent" />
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