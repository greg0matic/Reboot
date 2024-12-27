import { useState, useRef, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Send } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import mealIcon from '@/assets/meal_icon.png';

export interface OptionBubble {
  type: 'option';
  text: string;
  value: string;
  style?: 'default' | 'highlight';
}

export interface MealMetrics {
  calories: number;
  fat_g: number;
  protein_g: number;
  carbs_g: number;
}

export interface MealBubble {
  type: 'meal_component';
  data: {
    name: string;
    description: string;
    metrics: MealMetrics;
    category: string;
    context: {
      meal_type: string;
      tracking_time: string;
    };
  };
}

export type Bubble = OptionBubble | MealBubble;

export interface Message {
  role: 'user' | 'assistant';
  content: string;
  bubbles?: Bubble[];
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

export function ChatInterface({ messages, onSendMessage }: ChatInterfaceProps) {
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  const [metrics, setMetrics] = useState<NutritionMetrics>({
    calories: 0,
    fat: 0,
    protein: 0,
    carbs: 0
  });

  useEffect(() => {
    let totalCalories = 0;
    let totalFat = 0;
    let totalProtein = 0;
    let totalCarbs = 0;

    messages.forEach(message => {
      if (message.role === 'assistant' && message.bubbles) {
        message.bubbles
          .filter(bubble => bubble.type === 'meal_component')
          .forEach(bubble => {
            if (bubble.type === 'meal_component' && 'data' in bubble) {
              const mealBubble = bubble as unknown as MealBubble;
              if (mealBubble.data?.metrics) {
                totalCalories += Math.round(mealBubble.data.metrics.calories);
                totalFat += Math.round(mealBubble.data.metrics.fat_g);
                totalProtein += Math.round(mealBubble.data.metrics.protein_g);
                totalCarbs += Math.round(mealBubble.data.metrics.carbs_g);
              }
            }
          });
      }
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

  const renderOptionBubbles = (message: Message) => {
    if (!message.bubbles) return null;

    const options = message.bubbles.filter((bubble): bubble is OptionBubble => bubble.type === 'option');
    if (options.length === 0) return null;

    return (
      <div className="flex flex-wrap justify-end gap-2 mt-2">
        {options.map((option, index) => (
          <button
            key={`option-${index}`}
            onClick={() => handleOptionClick(option.value)}
            disabled={isLoading}
            className="inline-flex px-4 py-2 rounded-lg bg-gradient-to-r from-blue-50 to-blue-100 text-gray-900 shadow-sm hover:from-blue-100 hover:to-blue-200 transition-colors duration-200 text-left disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {option.text}
          </button>
        ))}
      </div>
    );
  };

  const handleExportLogs = async () => {
    try {
      const response = await fetch('/api/logs/export');
      if (!response.ok) {
        throw new Error('Failed to export logs');
      }

      const contentDisposition = response.headers.get('content-disposition');
      const filename = contentDisposition?.split('filename=')[1] || 'openai-logs.txt';

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      toast({
        title: 'Success',
        description: 'Logs exported successfully',
      });
    } catch (error) {
      console.error('Export logs error:', error);
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to export logs',
        variant: 'destructive',
      });
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#F2F6FC] [background-image:radial-gradient(#E2E7F3_1.5px,transparent_1.5px)] [background-size:16px_16px]">
      <div className="bg-white h-[90px] px-4 pt-6 shadow-sm flex items-center gap-4">
        <div className="h-12 w-12 flex items-center justify-center flex-shrink-0">
          <img
            src={mealIcon}
            alt="Meal Icon"
            className="h-10 w-10 object-contain"
          />
        </div>

        <div className="flex-1 grid grid-cols-4 gap-2">
          <div className="flex flex-col items-center justify-center">
            <span className="text-2xl font-bold text-gray-900">{metrics.calories}</span>
            <span className="text-xs text-gray-600">calories</span>
          </div>
          <div className="flex flex-col items-center justify-center">
            <span className="text-2xl font-bold text-gray-900">{metrics.fat}</span>
            <span className="text-xs text-gray-600">g fat</span>
          </div>
          <div className="flex flex-col items-center justify-center">
            <span className="text-2xl font-bold text-gray-900">{metrics.protein}</span>
            <span className="text-xs text-gray-600">g protein</span>
          </div>
          <div className="flex flex-col items-center justify-center">
            <span className="text-2xl font-bold text-gray-900">{metrics.carbs}</span>
            <span className="text-xs text-gray-600">g carbs</span>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto mobile-frame-content">
        <div className="min-h-full p-4 space-y-4">
          {messages.map((message, i) => (
            <div key={i} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'} gap-2`}>
              <div className={`flex flex-col ${
                message.role === 'user' ? 'items-end max-w-[85%]' : 'items-start w-[95%]'
              }`}>
                {message.role === 'assistant' && message.bubbles && message.bubbles
                  .filter((bubble): bubble is MealBubble => bubble.type === 'meal_component')
                  .map((bubble, index) => (
                    <div key={`meal-${index}`} className="mt-2 bg-blue-50 rounded-2xl p-4 shadow-sm w-full">
                      <div className="flex justify-between items-start mb-2">
                        <h3 className="font-semibold text-gray-900">{bubble.data.name}</h3>
                        <span className="text-xs text-gray-500">{bubble.data.context.meal_type}</span>
                      </div>
                      <p className="text-sm text-gray-600 mb-3">{bubble.data.description}</p>
                      <div className="grid grid-cols-4 gap-2 text-center">
                        <div className="bg-white/80 rounded-lg p-2">
                          <div className="font-semibold text-gray-900">{Math.round(bubble.data.metrics.calories)}</div>
                          <div className="text-xs text-gray-500">cal</div>
                        </div>
                        <div className="bg-white/80 rounded-lg p-2">
                          <div className="font-semibold text-gray-900">{Math.round(bubble.data.metrics.fat_g)}g</div>
                          <div className="text-xs text-gray-500">fat</div>
                        </div>
                        <div className="bg-white/80 rounded-lg p-2">
                          <div className="font-semibold text-gray-900">{Math.round(bubble.data.metrics.protein_g)}g</div>
                          <div className="text-xs text-gray-500">protein</div>
                        </div>
                        <div className="bg-white/80 rounded-lg p-2">
                          <div className="font-semibold text-gray-900">{Math.round(bubble.data.metrics.carbs_g)}g</div>
                          <div className="text-xs text-gray-500">carbs</div>
                        </div>
                      </div>
                    </div>
                  ))}

                {message.content && (
                  <div className={`rounded-2xl px-4 py-3 shadow-sm mt-2 ${
                    message.role === 'user'
                      ? 'bg-gradient-to-r from-blue-400 to-blue-500 text-white'
                      : 'bg-white'
                  }`}>
                    <span className={`text-xs font-medium block mb-1 ${
                      message.role === 'assistant' ? 'text-teal-600' : 'text-white/90'
                    }`}>
                      {message.role === 'assistant' ? 'AL' : 'You'}
                    </span>
                    <div className={`whitespace-pre-wrap ${message.role === 'assistant' ? 'text-gray-900' : ''}`}>
                      {message.content}
                    </div>
                  </div>
                )}

                {message.role === 'assistant' && renderOptionBubbles(message)}
                    <div key={`meal-${index}`} className="mt-2 bg-blue-50 rounded-2xl p-4 shadow-sm w-full">
                      <div className="flex justify-between items-start mb-2">
                        <h3 className="font-semibold text-gray-900">{bubble.data.name}</h3>
                        <span className="text-xs text-gray-500">{bubble.data.context.meal_type}</span>
                      </div>
                      <p className="text-sm text-gray-600 mb-3">{bubble.data.description}</p>
                      <div className="grid grid-cols-4 gap-2 text-center">
                        <div className="bg-white/80 rounded-lg p-2">
                          <div className="font-semibold text-gray-900">{Math.round(bubble.data.metrics.calories)}</div>
                          <div className="text-xs text-gray-500">cal</div>
                        </div>
                        <div className="bg-white/80 rounded-lg p-2">
                          <div className="font-semibold text-gray-900">{Math.round(bubble.data.metrics.fat_g)}g</div>
                          <div className="text-xs text-gray-500">fat</div>
                        </div>
                        <div className="bg-white/80 rounded-lg p-2">
                          <div className="font-semibold text-gray-900">{Math.round(bubble.data.metrics.protein_g)}g</div>
                          <div className="text-xs text-gray-500">protein</div>
                        </div>
                        <div className="bg-white/80 rounded-lg p-2">
                          <div className="font-semibold text-gray-900">{Math.round(bubble.data.metrics.carbs_g)}g</div>
                          <div className="text-xs text-gray-500">carbs</div>
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>
      </div>

      <div className="p-4 border-t border-gray-200/10">
        <form onSubmit={handleSubmit}>
          <div className="relative">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Send a message..."
              className="w-full resize-none bg-white rounded-xl pl-4 pr-12 py-3 focus:outline-none border-0 text-gray-900 placeholder-gray-500"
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