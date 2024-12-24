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

    const trimmedInput = input.trim();
    if (!trimmedInput) {
      return;
    }

    setInput('');
    setIsLoading(true);

    try {
      await onSendMessage(trimmedInput);
    } catch (error) {
      console.error('Failed to send message:', error);
      setInput(trimmedInput);
    } finally {
      setIsLoading(false);
    }
  };

function extractBubbleOptions(content: string): Array<{ label: string; value: string; style?: string }> {
  try {
    const lines = content.split('\n');
    const bubbles: Array<{ label: string; value: string; style?: string }> = [];

    for (const line of lines) {
      // Match markdown list format first (e.g., "- **Already Ate**: "I've already eaten."")
      const markdownMatch = line.match(/[-*]\s*\*\*(.*?)\*\*:\s*"(.*?)"/);
      if (markdownMatch) {
        bubbles.push({
          label: markdownMatch[2],
          value: markdownMatch[2],
          style: 'default'
        });
        continue;
      }

      // Match JSON format
      try {
        if (line.includes('{"text":')) {
          const jsonMatch = line.match(/\{[^}]+\}/);
          if (jsonMatch) {
            const parsed = JSON.parse(jsonMatch[0]);
            if (parsed.text) {
              bubbles.push({
                label: parsed.text,
                value: parsed.value || parsed.text,
                style: parsed.style || 'default'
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

  return (
    <div className="flex flex-col h-full bg-white">
      <div className="flex-1 overflow-y-auto mobile-frame-content [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-thumb]:bg-gray-300/50 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-track]:bg-transparent">
        <div className="min-h-full bg-white space-y-2">
          {messages.map((message, i) => {
            const options = message.options || extractBubbleOptions(message.content);

            // Enhanced content cleaning to remove any array syntax and maintain only the actual message
            const cleanContent = message.content
              .replace(/\[\s*(?:,?\s*)*\]/g, '') // Remove empty arrays with optional commas
              .replace(/\[\s*(?:\{[^}]*\}\s*,?\s*)*\]/g, '') // Remove arrays containing objects
              .replace(/^[-*]\s*\*\*(.*?)\*\*:\s*"(.*?)"$/gm, '') // Remove markdown bullet points
              .replace(/\{"text":[^}]+\}/g, '') // Remove JSON bubble objects
              .replace(/^\s*[\[\],]*\s*$/gm, '') // Remove lines containing only brackets and commas
              .replace(/\n\s*\n/g, '\n') // Remove multiple consecutive empty lines
              .trim();

            return (
              <div key={i}>
                <div className={`${message.role === 'assistant' ? 'bg-gray-50' : ''}`}>
                  <div className="max-w-3xl mx-auto px-4 py-2">
                    <div className={`flex gap-4`}>
                      <div className={`w-8 h-8 rounded-sm flex items-center justify-center flex-shrink-0 text-white ${
                        message.role === 'assistant' ? 'bg-teal-500' : 'bg-[#8C77EC]'
                      }`}>
                        {message.role === 'assistant' ? 'AL' : 'You'}
                      </div>
                      <div className="flex-1 whitespace-pre-wrap text-gray-900">
                        {cleanContent}
                      </div>
                    </div>
                  </div>
                </div>
                {message.role === 'assistant' && options && options.length > 0 && (
                  <div className="max-w-3xl mx-auto px-4 py-2 mt-2">
                    <div className="pl-12">
                      <div className="flex flex-wrap gap-2 mt-3">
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
                              px-4 py-2 mb-2
                              bg-gradient-to-r from-teal-500 to-teal-600
                              hover:from-teal-600 hover:to-teal-700
                              active:from-teal-700 active:to-teal-800
                              text-sm font-medium text-white 
                              rounded-full transition-all duration-200 
                              border border-transparent
                              shadow-sm hover:shadow-lg 
                              focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-teal-500 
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
                            <span className="absolute inset-0 rounded-full bg-blue-100/10 opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
                          </button>
                        ))}
                      </div>
                    </div>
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