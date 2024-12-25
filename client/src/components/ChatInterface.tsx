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
  'from-rose-300 to-rose-400',
  'from-orange-200 to-orange-300',
  'from-yellow-200 to-yellow-300',
  'from-green-200 to-green-300',
  'from-cyan-200 to-cyan-300',
  'from-blue-200 to-blue-300',
  'from-purple-200 to-purple-300'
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
    if (!input.trim()) return;

    setInput('');
    setIsLoading(true);

    try {
      await onSendMessage(input);
    } catch (error) {
      console.error('Failed to send message:', error);
      setInput(input);
    } finally {
      setIsLoading(false);
    }
  };

  function extractBubbleOptions(content: string): Array<{ label: string; value: string; style?: string }> {
    try {
      const lines = content.split('\n');
      const bubbles: Array<{ label: string; value: string; style?: string }> = [];

      for (const line of lines) {
        try {
          const trimmedLine = line.trim();
          if (trimmedLine.startsWith('{') && trimmedLine.endsWith('}')) {
            const parsed = JSON.parse(trimmedLine);
            if (parsed.text) {
              bubbles.push({
                label: parsed.text,
                value: parsed.value || parsed.text,
                style: parsed.style || 'default'
              });
            }
          }
        } catch (err) {
          // Skip invalid JSON
          continue;
        }
      }

      return bubbles;
    } catch (error) {
      console.warn('Failed to parse bubble options:', error);
      return [];
    }
  }

  return (
    <div className="flex flex-col h-full bg-[#F2F6FC] [background-image:radial-gradient(#E2E7F3_1.5px,transparent_1.5px)] [background-size:16px_16px]">
      <div className="flex-1 overflow-y-auto mobile-frame-content [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-thumb]:bg-gray-300/50 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-track]:bg-transparent">
        <div className="min-h-full space-y-4 p-4">
          {messages.map((message, i) => {
            const options = message.options || extractBubbleOptions(message.content);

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
                {message.role === 'assistant' && options && options.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-2 justify-end w-full">
                    {options.map((option, index) => (
                      <button
                        key={index}
                        onClick={() => {
                          setIsLoading(true);
                          const button = document.activeElement as HTMLElement;
                          button?.blur();
                          onSendMessage(option.value)
                            .finally(() => setIsLoading(false));
                        }}
                        disabled={isLoading}
                        className={`
                          group relative inline-flex items-center 
                          px-4 py-2
                          bg-gradient-to-r ${BUBBLE_COLORS[index % BUBBLE_COLORS.length]}
                          hover:brightness-105 active:brightness-95
                          text-sm font-medium text-white 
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

      <div className="p-4 border-t bg-white">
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