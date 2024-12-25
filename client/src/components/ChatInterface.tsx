import { useState, useRef, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Send } from 'lucide-react';
import mealIcon from '@/assets/meal_icon.svg';

interface ResponseOption {
  label: string;
  value: string;
  style?: string;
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
  const [metrics, setMetrics] = useState<NutritionMetrics>({
    calories: 0,
    fat: 0,
    protein: 0,
    carbs: 0
  });

  const extractMealComponents = (content: string): MealComponent[] => {
    try {
      const components: MealComponent[] = [];
      const jsonRegex = /{[\s\S]*?"type"\s*:\s*"meal_component"[\s\S]*?}/g;
      const matches = content.match(jsonRegex);

      if (matches) {
        matches.forEach(match => {
          try {
            const component = JSON.parse(match) as MealComponent;
            if (component.type === 'meal_component') {
              components.push(component);
            }
          } catch (err) {
            console.warn('Failed to parse meal component:', err);
          }
        });
      }

      return components;
    } catch (error) {
      console.warn('Failed to extract meal components:', error);
      return [];
    }
  };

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
      calories: Math.round(totalCalories),
      fat: Math.round(totalFat),
      protein: Math.round(totalProtein),
      carbs: Math.round(totalCarbs)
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
    const currentInput = input;
    setInput('');

    try {
      await onSendMessage(currentInput);
    } catch (error) {
      console.error('Failed to send message:', error);
      setInput(currentInput);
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
      {/* Metrics Panel */}
      <div className="bg-white h-[90px] px-4 pt-6 shadow-sm flex items-center gap-4">
        <div className="h-12 w-12 flex items-center justify-center flex-shrink-0">
          <img src={mealIcon} alt="Meal Icon" className="h-10 w-10 object-contain" />
        </div>
        <div className="flex-1 grid grid-cols-4 gap-2">
          <MetricDisplay value={metrics.calories} label="calories" />
          <MetricDisplay value={metrics.fat} label="g fat" />
          <MetricDisplay value={metrics.protein} label="g protein" />
          <MetricDisplay value={metrics.carbs} label="g carbs" />
        </div>
      </div>

      {/* Chat Messages */}
      <ScrollArea className="flex-1 px-4">
        <div className="py-4 space-y-4">
          {messages.map((message, i) => (
            <ChatMessage 
              key={i} 
              message={message} 
              onOptionClick={handleOptionClick} 
              isLoading={isLoading}
            />
          ))}
          <div ref={messagesEndRef} />
        </div>
      </ScrollArea>

      {/* Input Area */}
      <div className="px-4 py-3 bg-white border-t border-gray-100">
        <form onSubmit={handleSubmit} className="relative flex gap-2">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type a message..."
            disabled={isLoading}
            className="flex-1 pl-4 pr-12 py-3 h-12 resize-none bg-gray-50 border-gray-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent rounded-xl"
          />
          <Button 
            type="submit" 
            disabled={isLoading}
            className="px-4 h-12 bg-blue-500 hover:bg-blue-600 text-white rounded-xl transition-colors flex items-center justify-center min-w-[48px]"
          >
            {isLoading ? (
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
            ) : (
              <Send className="h-5 w-5" />
            )}
          </Button>
        </form>
      </div>
    </div>
  );
}

function MetricDisplay({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex flex-col items-center justify-center">
      <span className="text-2xl font-bold text-gray-900">{value}</span>
      <span className="text-xs text-gray-600">{label}</span>
    </div>
  );
}

function ChatMessage({ 
  message, 
  onOptionClick, 
  isLoading 
}: { 
  message: Message; 
  onOptionClick: (value: string) => Promise<void>;
  isLoading: boolean;
}) {
  const cleanContent = message.content
    .replace(/\{[\s\S]*?"type"\s*:\s*"meal_component"[\s\S]*?\}/g, '')
    .trim();

  return (
    <div className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
      <div className={`flex flex-col gap-2 ${
        message.role === 'user' ? 'items-end max-w-[85%]' : 'items-start w-[95%]'
      }`}>
        <div className={`rounded-xl px-4 py-2.5 ${
          message.role === 'user'
            ? 'bg-gradient-to-r from-blue-400 to-blue-500 text-white'
            : 'bg-white shadow-sm'
        }`}>
          <div className="whitespace-pre-wrap">
            {cleanContent}
          </div>
        </div>

        {message.role === 'assistant' && message.options && message.options.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {message.options.map((option, index) => (
              <button
                key={index}
                onClick={() => onOptionClick(option.value)}
                disabled={isLoading}
                className={`
                  px-4 py-2
                  bg-gradient-to-r from-blue-50 to-blue-100
                  text-sm text-gray-900 
                  rounded-xl transition-all duration-200 
                  shadow-sm hover:shadow 
                  transform hover:-translate-y-0.5 active:translate-y-0
                  disabled:opacity-50 disabled:cursor-not-allowed
                  disabled:hover:transform-none disabled:hover:shadow-sm
                  ${option.style === 'highlight' ? 'animate-pulse' : ''}
                `}
              >
                {option.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}