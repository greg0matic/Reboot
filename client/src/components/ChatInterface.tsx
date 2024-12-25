import { useState, useRef, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Send } from 'lucide-react';
import mealIcon from '@/assets/meal_icon.png';

interface OptionBubble {
  type: 'option';
  text: string;
  value: string;
  style?: 'default' | 'highlight';
}

interface MealMetrics {
  calories: number;
  fat_g: number;
  protein_g: number;
  carbs_g: number;
}

interface MealBubble {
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

type Bubble = OptionBubble | MealBubble;

interface Message {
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

  const [metrics, setMetrics] = useState<NutritionMetrics>({
    calories: 0,
    fat: 0,
    protein: 0,
    carbs: 0
  });

  const extractMealComponents = (content: string): MealBubble[] => {
    try {
      const components: MealBubble[] = [];

      // First try to parse structured bubbles array
      const lines = content.split('\n');
      for (const line of lines) {
        if (!line.trim()) continue;

        try {
          const parsed = JSON.parse(line.trim());
          if (parsed.type === 'meal_component' && 
              parsed.data?.metrics &&
              typeof parsed.data.metrics.calories === 'number') {
            components.push(parsed);
          }
        } catch (err) {
          // Skip non-JSON lines
        }
      }

      return components;
    } catch (error) {
      console.warn('Failed to extract meal components:', error);
      return [];
    }
  };

  // Update metrics calculation
  useEffect(() => {
    let totalCalories = 0;
    let totalFat = 0;
    let totalProtein = 0;
    let totalCarbs = 0;

    messages.forEach(message => {
      if (message.role === 'assistant') {
        const components = extractMealComponents(message.content);
        components.forEach(component => {
          if (component.data?.metrics) {
            totalCalories += Math.round(component.data.metrics.calories);
            totalFat += Math.round(component.data.metrics.fat_g);
            totalProtein += Math.round(component.data.metrics.protein_g);
            totalCarbs += Math.round(component.data.metrics.carbs_g);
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

  const extractBubbles = (content: string): Bubble[] => {
    try {
      const lines = content.split('\n');
      let bubbles: Bubble[] = [];

      // Try to find and parse "bubbles" array first
      for (const line of lines) {
        if (line.includes('"bubbles":')) {
          try {
            // Match the entire object containing the bubbles array
            const match = line.match(/\{[^}]*"bubbles"\s*:\s*(\[[^\]]*\])[^}]*\}/);
            if (match && match[1]) {
              const parsed = JSON.parse(`{"bubbles":${match[1]}}`);
              if (Array.isArray(parsed.bubbles)) {
                bubbles = parsed.bubbles;
                console.log('Parsed bubbles array:', bubbles);
                break;
              }
            }
          } catch (err) {
            console.warn('Failed to parse bubbles array:', err);
          }
        }
      }

      // If no bubbles found in array format, try parsing individual bubbles
      if (bubbles.length === 0) {
        for (const line of lines) {
          if (!line.trim()) continue;
          try {
            const parsed = JSON.parse(line.trim());
            if ((parsed.type === 'option' || parsed.type === 'meal_component') && 
                (parsed.text || parsed.data)) {
              bubbles.push(parsed);
              console.log('Parsed individual bubble:', parsed);
            }
          } catch (err) {
            // Skip non-JSON lines
          }
        }
      }

      return bubbles;
    } catch (error) {
      console.warn('Failed to extract bubbles:', error);
      return [];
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
        <div className="min-h-full p-4 space-y-4">
          {messages.map((message, i) => {
            // Extract non-JSON content
            const cleanContent = message.content
              .split('\n')
              .filter(line => !line.trim().startsWith('{') && !line.includes('"bubbles":'))
              .join('\n')
              .trim();

            // Extract bubbles
            const bubbles = extractBubbles(message.content);
            console.log('Extracted bubbles for message:', i, bubbles);

            const mealBubbles = bubbles.filter((bubble): bubble is MealBubble => 
              bubble.type === 'meal_component'
            );
            const optionBubbles = bubbles.filter((bubble): bubble is OptionBubble => 
              bubble.type === 'option'
            );

            return (
              <div key={i} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'} gap-2`}>
                <div className={`flex flex-col ${
                    message.role === 'user' ? 'items-end max-w-[85%]' : 'items-start w-[95%]'
                  }`}>

                  {/* Message bubble */}
                  {cleanContent && (
                    <div className={`rounded-2xl px-4 py-3 shadow-sm ${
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
                        {cleanContent}
                      </div>
                    </div>
                  )}

                  {/* Meal bubbles */}
                  {message.role === 'assistant' && mealBubbles.map((bubble, index) => (
                    <div key={`meal-${index}`} className="mt-2 bg-white rounded-2xl p-4 shadow-sm w-full">
                      <div className="flex justify-between items-start mb-2">
                        <h3 className="font-semibold text-gray-900">{bubble.data.name}</h3>
                        <span className="text-xs text-gray-500">{bubble.data.context.meal_type}</span>
                      </div>
                      <p className="text-sm text-gray-600 mb-3">{bubble.data.description}</p>
                      <div className="grid grid-cols-4 gap-2 text-center">
                        <div className="bg-gray-50 rounded-lg p-2">
                          <div className="font-semibold text-gray-900">{Math.round(bubble.data.metrics.calories)}</div>
                          <div className="text-xs text-gray-500">cal</div>
                        </div>
                        <div className="bg-gray-50 rounded-lg p-2">
                          <div className="font-semibold text-gray-900">{Math.round(bubble.data.metrics.fat_g)}g</div>
                          <div className="text-xs text-gray-500">fat</div>
                        </div>
                        <div className="bg-gray-50 rounded-lg p-2">
                          <div className="font-semibold text-gray-900">{Math.round(bubble.data.metrics.protein_g)}g</div>
                          <div className="text-xs text-gray-500">protein</div>
                        </div>
                        <div className="bg-gray-50 rounded-lg p-2">
                          <div className="font-semibold text-gray-900">{Math.round(bubble.data.metrics.carbs_g)}g</div>
                          <div className="text-xs text-gray-500">carbs</div>
                        </div>
                      </div>
                    </div>
                  ))}

                  {/* Option bubbles */}
                  {message.role === 'assistant' && optionBubbles.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {optionBubbles.map((bubble, index) => (
                        <button
                          key={index}
                          onClick={() => handleOptionClick(bubble.value)}
                          disabled={isLoading}
                          className={`
                            group relative inline-flex items-center 
                            px-4 py-2
                            bg-white
                            text-sm text-gray-900 
                            rounded-xl transition-all duration-200 
                            shadow-sm hover:shadow 
                            focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-blue-400 
                            transform hover:-translate-y-0.5 active:translate-y-0
                            cursor-pointer select-none
                            disabled:opacity-50 disabled:cursor-not-allowed
                            disabled:hover:transform-none disabled:hover:shadow-sm
                            ${bubble.style === 'highlight' ? 'bg-blue-50' : ''}
                          `}
                        >
                          <span className="relative">
                            {bubble.text}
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

      <div className="p-4 bg-white border-t">
        <form onSubmit={handleSubmit}>
          <div className="relative">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Send a message..."
              className="w-full resize-none bg-gray-50 rounded-xl pl-4 pr-12 py-3 focus:outline-none border-0 text-gray-900 placeholder-gray-500"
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
              className="absolute right-2 bottom-2.5 p-1.5 rounded-lg hover:bg-gray-200 transition-colors text-gray-900 hover:text-gray-700 disabled:opacity-50"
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