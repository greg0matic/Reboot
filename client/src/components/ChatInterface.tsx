import { useState, useRef, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Send } from 'lucide-react';
import mealIcon from '@/assets/meal_icon.png';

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

interface NutritionMetrics {
  calories: number;
  fat: number;
  protein: number;
  carbs: number;
}

interface MealComponent {
  type: 'meal_component';
  data: {
    name: string;
    description: string;
    metrics: {
      calories: number;
      fat_g: number;
      protein_g: number;
      carbs_g: number;
    };
    category: string;
    context: {
      meal_type: string;
      tracking_time: string;
    };
  };
}

export function ChatInterface({ messages, onSendMessage }: ChatInterfaceProps) {
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Initialize nutrition metrics state
  const [metrics, setMetrics] = useState<NutritionMetrics>({
    calories: 0,
    fat: 0,
    protein: 0,
    carbs: 0
  });

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Parse message content for meal component data and update metrics
  useEffect(() => {
    const updateMetricsFromMessage = (content: string) => {
      try {
        // Look for meal component JSON in the message
        const matches = content.match(/\{[\s\S]*?"type"\s*:\s*"meal_component"[\s\S]*?\}/g);

        if (matches) {
          const components = matches.map(match => JSON.parse(match) as MealComponent);

          // Calculate new cumulative metrics
          const newMetrics = components.reduce((acc, component) => {
            return {
              calories: acc.calories + component.data.metrics.calories,
              fat: acc.fat + component.data.metrics.fat_g,
              protein: acc.protein + component.data.metrics.protein_g,
              carbs: acc.carbs + component.data.metrics.carbs_g
            };
          }, {
            calories: metrics.calories,
            fat: metrics.fat,
            protein: metrics.protein,
            carbs: metrics.carbs
          });

          setMetrics(newMetrics);
        }
      } catch (error) {
        console.warn('Failed to parse meal component data:', error);
      }
    };

    // Process the latest message if it's from the assistant
    const lastMessage = messages[messages.length - 1];
    if (lastMessage?.role === 'assistant') {
      updateMetricsFromMessage(lastMessage.content);
    }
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

  // Reset metrics handler
  const handleResetMetrics = () => {
    setMetrics({
      calories: 0,
      fat: 0,
      protein: 0,
      carbs: 0
    });
  };

  return (
    <div className="flex flex-col h-full bg-[#F2F6FC] [background-image:radial-gradient(#E2E7F3_1.5px,transparent_1.5px)] [background-size:16px_16px]">
      {/* Top metrics frame */}
      <div className="bg-white h-[90px] px-4 pt-6 shadow-sm flex items-center gap-4">
        {/* Icon */}
        <div className="h-12 w-12 flex items-center justify-center flex-shrink-0">
          <img 
            src={mealIcon}
            alt="Meal Icon"
            className="h-10 w-10 object-contain"
          />
        </div>

        {/* Metrics with hover effects and animations */}
        <div className="flex-1 grid grid-cols-4 gap-2">
          <div className="flex flex-col items-center justify-center transition-all duration-300 hover:transform hover:scale-105">
            <span className="text-2xl font-bold text-gray-900">{metrics.calories}</span>
            <span className="text-xs text-gray-600">calories</span>
          </div>
          <div className="flex flex-col items-center justify-center transition-all duration-300 hover:transform hover:scale-105">
            <span className="text-2xl font-bold text-gray-900">{metrics.fat}g</span>
            <span className="text-xs text-gray-600">fat</span>
          </div>
          <div className="flex flex-col items-center justify-center transition-all duration-300 hover:transform hover:scale-105">
            <span className="text-2xl font-bold text-gray-900">{metrics.protein}g</span>
            <span className="text-xs text-gray-600">protein</span>
          </div>
          <div className="flex flex-col items-center justify-center transition-all duration-300 hover:transform hover:scale-105">
            <span className="text-2xl font-bold text-gray-900">{metrics.carbs}g</span>
            <span className="text-xs text-gray-600">carbs</span>
          </div>
        </div>

        {/* Reset button */}
        <button
          onClick={handleResetMetrics}
          className="p-2 rounded-full hover:bg-gray-100 transition-colors"
          title="Reset metrics"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-4 w-4 text-gray-500"
          >
            <path d="M21 12a9 9 0 0 0-9-9" />
            <path d="M3 12a9 9 0 0 1 9-9" />
            <path d="m17 3-5 5" />
            <path d="m7 21 5-5" />
            <path d="M21 12a9 9 0 0 1-9 9" />
            <path d="M3 12a9 9 0 0 0 9 9" />
          </svg>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto mobile-frame-content [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-thumb]:bg-gray-300/50 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-track]:bg-transparent">
          <div className="min-h-full space-y-2 p-2">
            {messages.map((message, i) => {
              const cleanContent = message.content
                .split('\n')
                .filter(line => {
                  // Filter out complete meal component JSON objects
                  const trimmedLine = line.trim();
                  return !(
                    trimmedLine.includes('"type": "meal_component"') ||
                    (trimmedLine.startsWith('{') && 
                     (trimmedLine.includes('"metrics"') || 
                      trimmedLine.includes('"context"')))
                  );
                })
                .join('\n')
                .trim();

              return (
                <div key={i} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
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

                    {message.role === 'assistant' && message.options && message.options.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-2 justify-end">
                        {message.options.map((option, index) => (
                          <button
                            key={index}
                            onClick={() => handleOptionClick(option.value)}
                            disabled={isLoading}
                            className={`
                              group relative inline-flex items-center 
                              px-4 py-2
                              bg-gradient-to-r from-blue-50 to-blue-100
                              text-sm text-gray-900 
                              rounded-xl transition-all duration-200 
                              shadow-sm hover:shadow 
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
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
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