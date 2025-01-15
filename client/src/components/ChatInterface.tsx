import { useState, useRef, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { ScrollArea } from '@/components/ui/scroll-area';
import { MessageCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import mealIcon from '@/assets/meal_icon.png';

export interface OptionBubble {
  type: 'option';
  label: string;
  style?: 'standard' | string;
}

export type Bubble = OptionBubble;

export type Message = {
  role: 'user';
  content: string;
} | {
  role: 'assistant';
  conversation_response?: {
    version: string;
    text: string;
    tone: string;
  };
  meal_metrics?: {
    type: string;
    data: {
      name: string;
      size: string;
      metrics: {
        calories: number;
        fat_g: number;
        protein_g: number;
        carbs_g: number;
      };
      category: string;
    };
  };
  next_question?: {
    text: string;
    explanation: string;
  };
  bubble_answers?: { bubble_text: string; bubble_type?: string }[];
};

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

  useEffect(() => {
    messages.forEach(message => {
      if (message.bubble_answers?.length) {
        console.log('Chat options:', message.bubble_answers);
      }
      if (message.meal_metrics) {
        console.log('Meal metrics:', message.meal_metrics);
      }
    });
  }, [messages]);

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
      // First parse any JSON in conversation response
      if (message.role === 'assistant' && message.conversation_response?.text) {
        const matches = message.conversation_response.text.match(/\n\n```json\n([\s\S]*?)\n```/g);
        if (matches) {
          matches.forEach(match => {
            try {
              const jsonContent = match.replace(/\n\n```json\n([\s\S]*?)\n```/, '$1');
              const parsed = JSON.parse(jsonContent);
              if (parsed.type === 'meal_component' && parsed.data?.metrics) {
                totalCalories += Math.round(parsed.data.metrics.calories);
                totalFat += Math.round(parsed.data.metrics.fat_g);
                totalProtein += Math.round(parsed.data.metrics.protein_g);
                totalCarbs += Math.round(parsed.data.metrics.carbs_g);
              }
            } catch (e) {
              console.error('Failed to parse meal metrics JSON:', e);
            }
          });
        }
      }

      // Then process any bubbles
      if (message.role === 'assistant' && message.meal_metrics) {
          const mealMetrics = message.meal_metrics;
          if (mealMetrics.data?.metrics) {
            totalCalories += Math.round(mealMetrics.data.metrics.calories);
            totalFat += Math.round(mealMetrics.data.metrics.fat_g);
            totalProtein += Math.round(mealMetrics.data.metrics.protein_g);
            totalCarbs += Math.round(mealMetrics.data.metrics.carbs_g);
          }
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
      console.error('Chat error:', {
        message: error instanceof Error ? error.message : 'Unknown error',
        error
      });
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
      console.error('Option selection error:', {
        message: error instanceof Error ? error.message : 'Unknown error',
        error
      });
    } finally {
      setIsLoading(false);
    }
  };

  const getBubbleAnswers = (message: Message) => {
    const knownProps = ['conversation_response', 'meal_metrics', 'next_question', 'role'];
    const bubblesProp = Object.keys(message).find(key => !knownProps.includes(key));

    if (!bubblesProp || !message[bubblesProp]) {
      return [];
    }

    const findDeepestArray = (obj: any): any[] => {
      if (Array.isArray(obj)) {
        // If array is empty, return empty array
        if (obj.length === 0) return [];
        // If the first element is an array, we want the deeper array
        if (Array.isArray(obj[0])) {
          return obj[0].length > 0 ? obj[0] : [];
        }
        return obj;
      }

      if (typeof obj === "object") {
        for (const value of Object.values(obj)) {
          const result = findDeepestArray(value);
          if (result.length > 0) {
            return result;
          }
        }
      }
      return [];
    };

    const array = findDeepestArray(message[bubblesProp]);
    if (array.length === 0) return [];
    return array
      .filter(item => {
        const text = typeof item === 'string' ? item : item.bubble_text;
        return text && text.trim().length > 0;
      })
      .map(item => {
        const text = typeof item === 'string' ? item : item.bubble_text;
        const cleanText = text.replace(/^'|'$/g, '').replace(/\n/g, ' ').replace(/^\+ /, '').trim();
        return typeof item === 'string' ? cleanText : { ...item, bubble_text: cleanText };
      });
  };


  const renderOptionBubbles = (message: Message) => {
    const answers = getBubbleAnswers(message);
    if (!answers.length) return null;

    return (
      <div className="flex flex-wrap justify-end gap-2 mt-2">
        {answers.map((answer, index) => {
          // Extract calories from parentheses for all answers
          const calories = answers.map(a => {
            const text = typeof a === 'string' ? a : a.bubble_text || '';
            const match = text.match(/\((\d+)\)/);
            return match ? parseInt(match[1]) : 0;
          });

          // Find max calories
          const maxCalories = Math.max(...calories);

          // Check if current answer has max calories
          const currentCalories = calories[index];
          const isHighestCalorie = currentCalories === maxCalories && currentCalories > 0;

          return (
            <button
              key={`answer-${index}`}
              onClick={() => handleOptionClick(typeof answer === 'string' ? answer : answer.bubble_text)}
              disabled={isLoading}
              className={cn(
                "inline-flex px-4 py-2 rounded-lg shadow-sm transition-colors duration-200 text-left disabled:opacity-50 disabled:cursor-not-allowed text-gray-900 hover:text-black",
                isHighestCalorie
                  ? "bg-gradient-to-r from-red-50 to-red-100 hover:from-red-100 hover:to-red-200"
                  : "bg-gradient-to-r from-blue-50 to-blue-100 hover:from-blue-100 hover:to-blue-200"
              )}
            >
              {typeof answer === 'string' ? answer : answer.bubble_text}
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <div className="flex flex-col h-full bg-[#F5F5F5] [background-image:radial-gradient(#E0E0E0_1.5px,transparent_1.5px)] [background-size:16px_16px]">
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
        <div className="min-h-full p-4 space-y-2">
          {messages.map((message, i) => {
            if (message.role === 'user') {
              return (
                <div key={i} className="flex justify-end gap-2">
                  <div className="flex flex-col items-end max-w-[85%]">
                    <div className="rounded-2xl px-4 py-2 shadow-sm mt-2 bg-blue-600 text-white">
                      <div className="text-sm text-white -mt-1">You</div>
                      <div className="space-y-2">
                        <div className="whitespace-pre-wrap">{message.content}</div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            }

            return (
              <div key={i} className="flex justify-start gap-2">
                <div className="flex flex-col items-start w-[95%]">
                  {message.meal_metrics && 
                   message.meal_metrics.data && 
                   message.meal_metrics.data.metrics && 
                   (message.meal_metrics.data.metrics.calories > 0 ||
                    message.meal_metrics.data.metrics.fat_g > 0 ||
                    message.meal_metrics.data.metrics.protein_g > 0 ||
                    message.meal_metrics.data.metrics.carbs_g > 0) && (
                    <div className="mt-2 bg-blue-50 rounded-2xl p-4 shadow-sm w-full">
                      <div className="mb-1">
                        <div className="flex flex-col gap-0.5">
                          <div className="flex justify-between items-start">
                            <h3 className="font-semibold text-gray-900">{message.meal_metrics.data.name}</h3>
                            <span className="text-xs text-gray-500">{message.meal_metrics.data.size}</span>
                          </div>
                        </div>
                      </div>
                      <div className="grid grid-cols-4 gap-2 text-center">
                        <div className="bg-white/80 rounded-lg p-2">
                          <div className="font-semibold text-gray-900">{Math.round(message.meal_metrics.data.metrics.calories)}</div>
                          <div className="text-xs text-gray-500">cal</div>
                        </div>
                        <div className="bg-white/80 rounded-lg p-2">
                          <div className="font-semibold text-gray-900">{Math.round(message.meal_metrics.data.metrics.fat_g)}g</div>
                          <div className="text-xs text-gray-500">fat</div>
                        </div>
                        <div className="bg-white/80 rounded-lg p-2">
                          <div className="font-semibold text-gray-900">{Math.round(message.meal_metrics.data.metrics.protein_g)}g</div>
                          <div className="text-xs text-gray-500">protein</div>
                        </div>
                        <div className="bg-white/80 rounded-lg p-2">
                          <div className="font-semibold text-gray-900">{Math.round(message.meal_metrics.data.metrics.carbs_g)}g</div>
                          <div className="text-xs text-gray-500">carbs</div>
                        </div>
                      </div>
                    </div>
                  )}

                  {message.conversation_response?.text && (
                    <div className="rounded-2xl px-4 py-2 shadow-sm mt-2 bg-white">
                      <div className="text-sm text-blue-600 -mt-1">Coach</div>
                      <div className="space-y-2">
                        <div className="whitespace-pre-wrap text-gray-900">
                          <div>{message.conversation_response.text}</div>
                          {message.next_question && (
                            <div className="text-sm text-gray-600 border-t border-gray-100 mt-2 pt-2">
                              {message.next_question.text}
                              {message.next_question.explanation && (
                                <div className="text-xs text-gray-500 mt-1">
                                  {message.next_question.explanation}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                  {renderOptionBubbles(message)}
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>
      </div>

      <div className="p-4 border-t border-gray-200/10">
        <form onSubmit={handleSubmit}>
          <div className="relative">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Chat with your coach..."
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
                <MessageCircle className="h-5 w-5" />
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}