import { useState, useEffect, useRef } from 'react';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { Send } from 'lucide-react';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  options?: Array<{ label: string; value: string; style?: string }>;
}

interface MealMetrics {
  calories: number;
  fat_g: number;
  protein_g: number;
  carbs_g: number;
}

interface MealComponent {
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

interface Props {
  messages: ChatMessage[];
  onSendMessage: (message: string) => void;
}

export function ChatInterface({ messages, onSendMessage }: Props) {
  const [input, setInput] = useState('');
  const [cumulativeMetrics, setCumulativeMetrics] = useState<MealMetrics>({
    calories: 0,
    fat_g: 0,
    protein_g: 0,
    carbs_g: 0
  });
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Parse JSON from message content
  const extractMealComponent = (content: string): MealComponent | null => {
    try {
      // Find JSON object in the message
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (!jsonMatch) return null;

      const parsed = JSON.parse(jsonMatch[0]);

      // Validate the structure
      if (parsed.type === 'meal_component' && 
          parsed.data?.metrics &&
          typeof parsed.data.metrics.calories === 'number') {
        return parsed;
      }
    } catch (error) {
      console.error('Failed to parse meal component:', error);
    }
    return null;
  };

  // Update metrics whenever messages change
  useEffect(() => {
    const lastMessage = messages[messages.length - 1];
    if (lastMessage?.role === 'assistant') {
      const mealComponent = extractMealComponent(lastMessage.content);
      if (mealComponent) {
        setCumulativeMetrics(prev => ({
          calories: prev.calories + mealComponent.data.metrics.calories,
          fat_g: prev.fat_g + mealComponent.data.metrics.fat_g,
          protein_g: prev.protein_g + mealComponent.data.metrics.protein_g,
          carbs_g: prev.carbs_g + mealComponent.data.metrics.carbs_g
        }));
      }
    }
  }, [messages]);

  // Extract bubble options from message content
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

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    onSendMessage(input);
    setInput('');
  };

  return (
    <div className="flex flex-col h-full bg-background">
      {/* Metrics Display */}
      <div className="flex items-center justify-between p-4 border-b border-border">
        <div className="flex items-center gap-4">
          <img src="/meal_icon.png" alt="Meal" className="w-8 h-8" />
          <div className="grid grid-cols-4 gap-4">
            <div className="text-center">
              <div className="font-medium">{cumulativeMetrics.calories}</div>
              <div className="text-xs text-muted-foreground">calories</div>
            </div>
            <div className="text-center">
              <div className="font-medium">{cumulativeMetrics.fat_g}g</div>
              <div className="text-xs text-muted-foreground">fat</div>
            </div>
            <div className="text-center">
              <div className="font-medium">{cumulativeMetrics.protein_g}g</div>
              <div className="text-xs text-muted-foreground">protein</div>
            </div>
            <div className="text-center">
              <div className="font-medium">{cumulativeMetrics.carbs_g}g</div>
              <div className="text-xs text-muted-foreground">carbs</div>
            </div>
          </div>
        </div>
      </div>

      {/* Chat Messages */}
      <ScrollArea className="flex-1 p-4">
        <div className="space-y-4">
          {messages.map((message, index) => (
            <div
              key={index}
              className={`flex ${
                message.role === 'user' ? 'justify-end' : 'justify-start'
              }`}
            >
              <Card
                className={`px-4 py-2 max-w-[80%] ${
                  message.role === 'user'
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted'
                }`}
              >
                <div className="space-y-2">
                  <div className="whitespace-pre-wrap">{message.content}</div>
                  {message.options && message.options.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {message.options.map((option, optionIndex) => (
                        <Button
                          key={optionIndex}
                          variant={option.style === 'default' ? 'secondary' : 'outline'}
                          size="sm"
                          onClick={() => onSendMessage(option.value)}
                          className="text-sm"
                        >
                          {option.label}
                        </Button>
                      ))}
                    </div>
                  )}
                </div>
              </Card>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>
      </ScrollArea>

      {/* Input Area */}
      <form onSubmit={handleSubmit} className="p-4 border-t border-border">
        <div className="flex gap-2">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type a message..."
            className="flex-1"
          />
          <Button type="submit" size="icon">
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </form>
    </div>
  );
}