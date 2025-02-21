import {useRef, useState} from 'react';
import type {Message} from '@/components/ChatInterface';
import {ChatInterface} from '@/components/ChatInterface';
import {useToast} from '@/hooks/use-toast';
import {useParams} from "react-router-dom";

interface HomeProps {
    currentScreen: 'plan' | 'goals' | 'meal' | 'my_meals' | 'tracking' | 'nutrition' | 'exercise' | 'status' | 'developers';
    setCurrentScreen: (screen: 'plan' | 'goals' | 'meal' | 'my_meals' | 'tracking' | 'nutrition' | 'exercise' | 'status' | 'developers') => void;
    messages: Message[];
    onSendMessage: (message: string) => Promise<void>;
    authFetch: any;
}

export default function Home({currentScreen, setCurrentScreen, onSendMessage, authFetch}: HomeProps) {
    const { mealType } = useParams();

    const [mealName, setMealName] = useState<string>('');
    const fileInputRef = useRef<HTMLInputElement>(null);
    const {toast} = useToast();

    return (
        <ChatInterface mealType={mealType} onSendMessage={onSendMessage} setCurrentScreen={setCurrentScreen}
                       authFetch={authFetch}/>
    );
}
