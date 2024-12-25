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

// Function to parse JSON bubble options from the message content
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

export function ChatInterface({ messages, onSendMessage }: ChatInterfaceProps) {
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Initialize metrics state with default values
  const [metrics, setMetrics] = useState<NutritionMetrics>({
    calories: 0,
    fat: 0,
    protein: 0,
    carbs: 0
  });

  // Function to extract meal components from message content
  const extractMealComponents = (content: string): MealComponent[] => {
    try {
      const components: MealComponent[] = [];
      const lines = content.split('\n');

      for (const line of lines) {
        if (line.includes('"type": "meal_component"')) {
          try {
            const jsonStr = line.trim();
            const component = JSON.parse(jsonStr) as MealComponent;
            if (component.type === 'meal_component') {
              components.push(component);
            }
          } catch (err) {
            console.warn('Failed to parse meal component:', err);
          }
        }
      }

      return components;
    } catch (error) {
      console.warn('Failed to extract meal components:', error);
      return [];
    }
  };

  // Update metrics when messages change
  useEffect(() => {
    let totalCalories = 0;
    let totalFat = 0;
    let totalProtein = 0;
    let totalCarbs = 0;

    messages.forEach(message => {
      const components = extractMealComponents(message.content);
      components.forEach(component => {
        totalCalories += component.data.metrics.calories;
        totalFat += component.data.metrics.fat_g;
        totalProtein += component.data.metrics.protein_g;
        totalCarbs += component.data.metrics.carbs_g;
      });
    });

    setMetrics({
      calories: totalCalories,
      fat: totalFat,
      protein: totalProtein,
      carbs: totalCarbs
    });
  }, [messages]);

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
          <img 
            src={mealIcon}
            alt="Meal Icon"
            className="h-10 w-10 object-contain"
          />
        </div>

        {/* Metrics */}
        <div className="flex-1 grid grid-cols-4 gap-2">
          {/* Calories */}
          <div className="flex flex-col items-center justify-center">
            <span className="text-2xl font-bold text-gray-900">{metrics.calories}</span>
            <span className="text-xs text-gray-600">calories</span>
          </div>
          {/* Fat */}
          <div className="flex flex-col items-center justify-center">
            <span className="text-2xl font-bold text-gray-900">{metrics.fat}</span>
            <span className="text-xs text-gray-600">g fat</span>
          </div>
          {/* Protein */}
          <div className="flex flex-col items-center justify-center">
            <span className="text-2xl font-bold text-gray-900">{metrics.protein}</span>
            <span className="text-xs text-gray-600">g protein</span>
          </div>
          {/* Carbs */}
          <div className="flex flex-col items-center justify-center">
            <span className="text-2xl font-bold text-gray-900">{metrics.carbs}</span>
            <span className="text-xs text-gray-600">g carbs</span>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto mobile-frame-content [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-thumb]:bg-gray-300/50 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-track]:bg-transparent">
        <div className="min-h-full space-y-2 p-2">
          {messages.map((message, i) => {
            // Extract bubble options from the message content
            const bubbles = extractBubbleOptions(message.content);

            // Clean the content: remove markdown bullet points, JSON objects, and array syntax
            const cleanContent = message.content
              .replace(/^[-*]\s+/gm, '') // Remove bullet points
              .replace(/^•\s+/gm, '') // Remove bullet points (dot)
              .replace(/\{"text":[^}]+\}/g, '') // Remove JSON bubble objects
              .replace(/\[\s*(?:\{[^}]*\}\s*,?\s*)*\]/g, '') // Remove array syntax with objects
              .replace(/^\s*\[\s*,?\s*\]\s*$/gm, '') // Remove empty arrays
              .replace(/\[\s*\]/g, '') // Remove any remaining empty arrays
              .replace(/^\s*-\s+/gm, '') // Remove any remaining dashes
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

                  {message.role === 'assistant' && bubbles.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {bubbles.map((option, index) => (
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