import {useRef, useState} from 'react';
import type {Message} from '@/components/ChatInterface';
import {ChatInterface} from '@/components/ChatInterface';
import {useToast} from '@/hooks/use-toast';
import {MealResponse} from "../../../shared/schema";

interface HomeProps {
    currentScreen: 'plan' | 'goals' | 'meal' | 'my_meals' | 'tracking' | 'nutrition' | 'exercise' | 'status' | 'developers';
    setCurrentScreen: (screen: 'plan' | 'goals' | 'meal' | 'my_meals' | 'tracking' | 'nutrition' | 'exercise' | 'status' | 'developers') => void;
}

export default function Home({currentScreen, setCurrentScreen}: HomeProps) {
    const [messages, setMessages] = useState<Message[]>([]);
    const [mealName, setMealName] = useState<string>('');
    const fileInputRef = useRef<HTMLInputElement>(null);
    const {toast} = useToast();

    // Remove URL-based navigation

    const handleSendMessage = async (message: string, showUserMessage: boolean = true) => {
        if (!message || typeof message !== 'string') return;

        try {
            if (showUserMessage) {
                setMessages(prev => {
                    const newMessages = [...prev, {role: 'user', content: message}];
                    if (newMessages.length === 2 && newMessages[1].role === 'user') {
                        setMealName(newMessages[1].conversation_response?.text.charAt(0).toUpperCase() + newMessages[1].conversation_response?.text.slice(1) || '');
                    }
                    localStorage.setItem('messages', JSON.stringify(newMessages));
                    return newMessages;
                });
            }

            const response = await fetch('/api/chat', {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({message}),
            });

            if (!response.ok) {
                throw new Error('Failed to get response from server');
            }

            const data = await response.json() as MealResponse;
            setMessages(prev => {
                const newMessages = [...prev, data];
                localStorage.setItem('messages', JSON.stringify(newMessages));
                return newMessages;
            });
        } catch (error: any) {
            console.error('Chat error:', error);
            toast({
                title: 'Error',
                description: error.message || 'Failed to send message',
                variant: 'destructive',
            });
        }
    };

    return (
        <ChatInterface messages={messages} onSendMessage={handleSendMessage} setCurrentScreen={setCurrentScreen}/>
    );
}