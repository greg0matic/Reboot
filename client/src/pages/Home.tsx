import { useState, useRef } from 'react';
import { ChatInterface } from '@/components/ChatInterface';
import { MobileFrame } from '@/components/MobileFrame';
import { useToast } from '@/hooks/use-toast';
import NutritionPage from './NutritionPage';
import ExercisePage from './ExercisePage';
import GoalsPage from './GoalsPage';
import PlanPage from './PlanPage';
import MyMealsPage from './MyMealsPage';
import TrackingPage from './TrackingPage';
import StatusPage from './StatusPage';
import type { Message, OptionBubble, MealBubble, Bubble } from '@/components/ChatInterface';

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [currentPage, setCurrentPage] = useState<'plan' | 'goals' | 'meal' | 'my_meals' | 'tracking' | 'nutrition' | 'exercise' | 'status'>('status');
  const [mealName, setMealName] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const handlePageChange = (direction: 'prev' | 'next') => {
    const pages: ('plan' | 'goals' | 'meal' | 'my_meals' | 'tracking' | 'nutrition' | 'exercise' | 'status')[] = ['status', 'plan', 'goals', 'meal', 'my_meals', 'tracking', 'nutrition', 'exercise'];
    const currentIndex = pages.indexOf(currentPage);
    
    if (direction === 'prev' && currentIndex > 0) {
      setCurrentPage(pages[currentIndex - 1]);
    } else if (direction === 'next' && currentIndex < pages.length - 1) {
      setCurrentPage(pages[currentIndex + 1]);
    }
  };

  const handleSendMessage = async (message: string, showUserMessage: boolean = true) => {
    if (!message.trim()) return;

    if (showUserMessage) {
      setMessages((prev: Message[]) => {
        const newMessages = [...prev, { role: 'user', content: message }];
        // Set meal name from the second user message
        if (newMessages.length === 2 && newMessages[1].role === 'user') {
          console.log('Setting meal name:', newMessages[1].content);
          setMealName(newMessages[1].content.charAt(0).toUpperCase() + newMessages[1].content.slice(1));
        }
        console.log('Current messages:', newMessages);
        localStorage.setItem('messages', JSON.stringify(newMessages));
        return newMessages;
      });
    }

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message }),
      });

      if (!response.ok) {
        throw new Error('Failed to get response from server');
      }

      const data = await response.json();

      // Initialize bubbles array and set default message
      const bubbles: Bubble[] = [];
      let mainMessage = data.response;

      try {
        // Look for JSON payload with or without preceding line breaks
        const matches = data.response.match(/(?:^|\n\n)```json\n([\s\S]*?)\n```([\s\S]*)?$/);

        if (matches) {
          const [fullMatch, jsonPart, remainingText = ''] = matches;

          try {
            const metricsData = JSON.parse(jsonPart.trim());

            if (metricsData?.type === 'meal_component' && metricsData?.data?.metrics) {
              if (metricsData.data.name) {
                metricsData.data.name = metricsData.data.name.replace(/\*\*/g, '');
              }
              // Add size to description if present
              if (metricsData.data.size) {
                metricsData.data.description = metricsData.data.size;
              }
              bubbles.push(metricsData as MealBubble);
              
              // Only show the text after metrics
              mainMessage = remainingText ? remainingText.trim() : '';
            }
          } catch (jsonError) {
            console.warn('Failed to parse metrics JSON:', jsonError);
            // Keep the original message intact if JSON parsing fails
          }
        }

        // Process option bubbles at the end of message
        const optionsMatch = mainMessage.match(/\n((?:[-•]\s*[^\n]+\n?)+)$/);
        if (optionsMatch) {
          const optionsText = optionsMatch[1];
          const optionLines = optionsText.split('\n');
          
          optionLines.forEach(line => {
            const match = line.match(/^[-•]\s*(.+)/);
            if (match) {
              bubbles.push({
                type: 'option',
                text: match[1].trim(),
                value: match[1].trim()
              });
            }
          });

          // Remove options from main message
          mainMessage = mainMessage.slice(0, mainMessage.indexOf('\n' + optionsText));
        }
      } catch (parseError) {
        console.warn('Error processing response format:', parseError);
        // Keep original message if any parsing fails
      }

      // Add the processed message to the chat
setMessages((prev: Message[]) => {
        const newMessages = [
          ...prev,
          {
            role: 'assistant',
            content: mainMessage.trim(),
            bubbles: bubbles.length > 0 ? bubbles : undefined
          },
        ];
        localStorage.setItem('messages', JSON.stringify(newMessages));
        return newMessages;
      });
    } catch (error: any) {
      console.error('Chat error:', error);
      const errorMessage = error.response?.data?.error || error.message || 'Failed to send message';
      toast({
        title: 'Error',
        description: errorMessage,
        variant: 'destructive',
      });
      
      // Log detailed error information
      if (error.response) {
        console.error('Response data:', error.response.data);
        console.error('Response status:', error.response.status);
      }
    }
  };

  const handleStart = async () => {
    const systemMessage = {
      role: 'system',
      content: JSON.stringify({
        instructions: {
          title: "Instructions for Reporting Calories and Other Healthy Eating Metrics",
          description: "These instructions guide the conversational flow for discussing meals, emphasizing context-awareness, dynamic interactions, and ensuring that meal metrics (calories, fat, protein, and carbs) are consistently reported using JSON structures in the background.",
          key_principles: [
            "Clarity and Simplicity: Ensure responses are easy to understand and broken into manageable parts.",
            "Focus on Significant Calorie Contributors First: Begin with the components that have the greatest calorie impact.",
            "Comprehensive Reporting: Always include calories, fat, protein, and carbs in JSON structures for all components and summaries.",
            "Step-by-Step Guidance: Direct the user through the meal description process incrementally"
          ],
          meal_taxonomy: {
            primary_item: "The main component of the meal including base items",
            toppings: "Enhancements directly associated with the primary item",
            sides: "Accompanying items not part of the primary item",
            drinks: "The beverage accompanying the meal",
            extras: "Optional or additional components"
          },
          general_flow: {
            step_1: {
              prompt: "What do you plan to eat?",
              details: "Use an open-ended question to initiate the discussion"
            },
            step_2: {
              primary_item: "Highlight calorie significance and get details",
              example: "The patty is usually the biggest calorie contributor to a burger. What type of patty is it?"
            },
            step_3: {
              toppings: "Group toppings together and ask an open-ended question",
              example: "What toppings would you like on your burger?"
            },
            step_4: {
              sides: "Ask about common accompaniments",
              example: "Any sides with your burger?"
            },
            step_5: {
              drinks: "Ask about beverages",
              example: "What are you drinking with your meal?"
            }
          },
          special_cases: {
            vague_input: {
              handling: "Politely redirect to clarify while staying aligned with the structured flow"
            }
          }
        }
      })
    };
    await handleSendMessage(JSON.stringify(systemMessage), false);
  };

  const handleImportInstructions = () => {
    fileInputRef.current?.click();
  };

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const instructions = text.trim();

      const response = await fetch('/api/chat/instructions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ instructions }),
      });

      if (!response.ok) {
        throw new Error('Failed to import instructions');
      }

      toast({
        title: 'Success',
        description: 'Instructions imported successfully.',
      });

      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (error) {
      console.error('Failed to import instructions:', error);
      toast({
        title: 'Error',
        description: 'Failed to import instructions. Please try again.',
        variant: 'destructive',
      });
    }
  };

  const handleResetApp = async () => {
    try {
      await Promise.all([
        fetch('/api/chat/reset', { method: 'POST' }),
        fetch('/api/logs/clear', { method: 'POST' })
      ]);
      setMessages([]);
      toast({
        title: 'Success',
        description: 'Application and logs have been reset successfully.',
      });
    } catch (error) {
      console.error('Failed to reset app:', error);
      toast({
        title: 'Error',
        description: 'Failed to reset the application.',
        variant: 'destructive',
      });
    }
  };

  const handleResetChat = () => {
    setMessages([]);
    toast({
      title: 'Success',
      description: 'Chat history has been cleared.',
    });
  };

  return (
    <div className="min-h-screen bg-gray-100 p-4">
      <div className="container mx-auto max-w-6xl">
        <input
          type="file"
          ref={fileInputRef}
          className="hidden"
          accept="*"
          onChange={handleFileSelect}
        />
        <MobileFrame
          deviceType="iphone-14"
          onImportInstructions={handleImportInstructions}
          onResetApp={handleResetApp}
          onResetChat={handleResetChat}
          onStart={handleStart}
          onPageChange={handlePageChange}
        >
          {currentPage === 'plan' && <PlanPage />}
          {currentPage === 'goals' && <GoalsPage />}
          {currentPage === 'my_meals' && <MyMealsPage />}
          {currentPage === 'meal' && (
            <ChatInterface
              messages={messages}
              onSendMessage={handleSendMessage}
            />
          )}
          {currentPage === 'nutrition' && <NutritionPage mealName={mealName} />}
          {currentPage === 'exercise' && <ExercisePage />}
          {currentPage === 'tracking' && <TrackingPage />}
          {currentPage === 'status' && <StatusPage />}
        </MobileFrame>
      </div>
    </div>
  );
}