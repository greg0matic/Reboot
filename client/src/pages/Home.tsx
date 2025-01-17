import {useRef, useState} from 'react';
import type {Message} from '@/components/ChatInterface';
import {ChatInterface} from '@/components/ChatInterface';
import {useToast} from '@/hooks/use-toast';
import {MealResponse} from "../../../shared/schema";

interface HomeProps {
    currentScreen: 'plan' | 'goals' | 'meal' | 'my_meals' | 'tracking' | 'nutrition' | 'exercise' | 'status' | 'developers';
    setCurrentScreen: (screen: 'plan' | 'goals' | 'meal' | 'my_meals' | 'tracking' | 'nutrition' | 'exercise' | 'status' | 'developers') => void;
    messages: Message[];
    onSendMessage: (message: string) => Promise<void>;
}

export default function Home({currentScreen, setCurrentScreen, messages, onSendMessage}: HomeProps) {
    const [mealName, setMealName] = useState<string>('');
    const fileInputRef = useRef<HTMLInputElement>(null);
    const {toast} = useToast();

    // Remove URL-based navigation

    return (
        <ChatInterface messages={messages} onSendMessage={onSendMessage} setCurrentScreen={setCurrentScreen}/>
    );
}