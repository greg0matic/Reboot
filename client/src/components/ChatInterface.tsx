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
  onSendMessage: (message: string) => void;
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
    
    // Trim the input and check if it's empty
    const trimmedInput = input.trim();
    if (!trimmedInput) {
      return;
    }

    // Clear input immediately for better UX
    setInput('');
    setIsLoading(true);

    try {
      await onSendMessage(trimmedInput);
    } catch (error) {
      console.error('Failed to send message:', error);
      // Restore input if sending fails
      setInput(trimmedInput);
    } finally {
      setIsLoading(false);
    }
  };

  function extractBubbleOptions(content: string): Array<{ label: string; value: string; style?: string }> {
    try {
      // Default options if no valid options are found
      const defaultOptions = [{
        label: "Start conversation",
        value: "start",
        style: "default"
      }];

      if (!content || typeof content !== 'string') {
        return defaultOptions;
      }

      if (!content.includes('---OPTIONS START---') || !content.includes('---OPTIONS END---')) {
        return defaultOptions;
      }

      const optionsMatch = content.match(/---OPTIONS START---([\s\S]*?)---OPTIONS END---/);
      if (!optionsMatch) {
        return defaultOptions;
      }

      const optionsText = optionsMatch[1].trim();
      const jsonMatch = optionsText.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        return defaultOptions;
      }

      const parsed = JSON.parse(jsonMatch[0]);
      if (!parsed.bubbles || !Array.isArray(parsed.bubbles)) {
        return defaultOptions;
      }

      const validBubbles = parsed.bubbles.filter(bubble => 
        bubble && typeof bubble === 'object' && 
        typeof bubble.text === 'string' && bubble.text.trim() !== ''
      );

      if (validBubbles.length === 0) {
        return defaultOptions;
      }

      return validBubbles.map(bubble => ({
        label: bubble.text.trim(),
        value: (bubble.value || bubble.text).trim(),
        style: bubble.style || 'default'
      }));
    } catch (error) {
      return [{
        label: "Start conversation",
        value: "start",
        style: "default"
      }];
    }
  }

  return (
    <div className="flex flex-col h-full bg-white">
      <div className="flex-1 overflow-y-auto mobile-frame-content [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-thumb]:bg-gray-300/50 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-track]:bg-transparent">
        <div className="min-h-full bg-white space-y-2">
          {messages.map((message, i) => {
            // Extract bubble options from message content if they exist
            const options = message.options || extractBubbleOptions(message.content);
            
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
                        {message.content.split(/---OPTIONS START---/)[0].trim()}
                      </div>
                    </div>
                  </div>
                </div>
                {message.role === 'assistant' && message.options && message.options.length > 0 && (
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