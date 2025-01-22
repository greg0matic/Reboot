import React, {useEffect, useRef, useState} from 'react';
import {cn} from '@/lib/utils';
import {NutritionMetrics} from '@/components/NutritionMetrics';
import {MessageCircle} from 'lucide-react';
import {useToast} from '@/hooks/use-toast';
import backButton from '../assets/noun-back-button-2916775.png';
import {ChatPostRequest, MealResponse, NewChatRequest, NewChatResponse} from "../../../shared/schema";
import {NavLink} from "react-router-dom";
import {ChatMessage} from "@/components/ChatMessage";

export type Message = {
    role: 'user';
    content: string;
};

type MessageOrResponse = Message | MealResponse;

interface ChatInterfaceProps {
    mealType: string;
}

interface NutritionMetrics {
    calories: number;
    fat: number;
    protein: number;
    carbs: number;
}

export function ChatInterface({mealType}: ChatInterfaceProps) {
    const [messages, setMessages] = useState<Array<MessageOrResponse>>([]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const {toast} = useToast();
    const [chatId, setChatId] = useState('');

    useEffect(() => {
        if (chatId) {
            return;
        }
        let cancel = false;
        const req: NewChatRequest = {
            mealType: mealType
        }
        const fetchData = async () => {
            const resp = await fetch('/api/chat/new', {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify(req),
            });
            const response = await resp.json() as NewChatResponse;
            if (cancel) {
                return;
            }
            setChatId(response.chatId);
            setMessages(prev => [...prev, response.meal]);
        }
        fetchData();
        return () => cancel = true;
    }, [chatId]);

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
            // Then process any bubbles
            if (message.meal_component) {
                const metrics = message.meal_component.metrics;
                totalCalories += Math.round(metrics.calories);
                totalFat += Math.round(metrics.fat_g);
                totalProtein += Math.round(metrics.protein_g);
                totalCarbs += Math.round(metrics.carbs_g);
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
        messagesEndRef.current?.scrollIntoView({behavior: "smooth"});
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const onSendMessage = async function (message: string) {
        const userMessage: Message = {
            role: 'user',
            content: message
        };
        setMessages(prev => [...prev, userMessage]);

        let req: ChatPostRequest = {
            chatId: chatId,
            message: message
        };
        const resp = await fetch('/api/chat/post', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify(req),
        });
        const response = await resp.json() as NewChatResponse;
        setMessages(prev => [...prev, response.meal]);
    }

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

    const renderOptionBubbles = (message: Message) => {
        const answers = message.bubble_answers;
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
        <div
            className="flex flex-col h-[100vh] bg-[#F5F5F5] [background-image:radial-gradient(#E0E0E0_1.5px,transparent_1.5px)] [background-size:16px_16px]">
            <div className="bg-blue-50 h-[90px] px-4 pt-6 shadow-sm flex items-center gap-4 flex-shrink-0">
                <div className="h-12 w-12 flex items-center justify-center flex-shrink-0">
                    <NavLink
                        to="/">
                        <img
                            src={backButton}
                            alt="Back Button"
                            className="h-10 w-10 object-contain cursor-pointer"
                        />
                    </NavLink>
                </div>

                <div className="flex-1 cursor-pointer" onClick={() => setCurrentScreen('nutrition')}>
                    <NutritionMetrics metrics={{
                        calories: metrics.calories,
                        fat_g: metrics.fat,
                        protein_g: metrics.protein,
                        carbs_g: metrics.carbs
                    }}/>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto">
                <div className="h-full p-4 space-y-2">
                    {messages.map((message, i) => {
                        if (message.role === 'user') {
                            return (
                                <ChatMessage key={i} message={message}/>
                            );
                        }

                        return (
                            <div key={i} className="flex justify-start gap-2">
                                <div className="flex flex-col items-start w-[95%]">
                                    {message.meal_component.metrics &&
                                        (message.meal_component.metrics.calories > 0 ||
                                            message.meal_component.metrics.fat_g > 0 ||
                                            message.meal_component.metrics.protein_g > 0 ||
                                            message.meal_component.metrics.carbs_g > 0) && (
                                            <div className="mt-2 bg-blue-50 rounded-2xl px-4 py-2 shadow-sm w-full">
                                                <div className="mb-1">
                                                    <div className="flex flex-col gap-0.5">
                                                        <div className="flex justify-between items-start">
                                                            <h3 className="font-semibold text-gray-900">{message.meal_component.name}</h3>
                                                            <span
                                                                className="text-xs text-gray-500">{message.meal_component.size}</span>
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="grid grid-cols-4 gap-2 text-center">
                                                    <div className="bg-white/80 rounded-lg p-2">
                                                        <div
                                                            className="font-semibold text-gray-900">{Math.round(message.meal_component.metrics.calories)}</div>
                                                        <div className="text-xs text-gray-500">cal</div>
                                                    </div>
                                                    <div className="bg-white/80 rounded-lg p-2">
                                                        <div
                                                            className="font-semibold text-gray-900">{Math.round(message.meal_component.metrics.fat_g)}g
                                                        </div>
                                                        <div className="text-xs text-gray-500">fat</div>
                                                    </div>
                                                    <div className="bg-white/80 rounded-lg p-2">
                                                        <div
                                                            className="font-semibold text-gray-900">{Math.round(message.meal_component.metrics.protein_g)}g
                                                        </div>
                                                        <div className="text-xs text-gray-500">protein</div>
                                                    </div>
                                                    <div className="bg-white/80 rounded-lg p-2">
                                                        <div
                                                            className="font-semibold text-gray-900">{Math.round(message.meal_component.metrics.carbs_g)}g
                                                        </div>
                                                        <div className="text-xs text-gray-500">carbs</div>
                                                    </div>
                                                </div>
                                            </div>
                                        )}

                                    {message.conversation_response && (
                                        <div className="rounded-2xl px-4 py-2 shadow-sm mt-2 bg-white">
                                            <div className="text-sm text-blue-600 -mt-1">Coach</div>
                                            <div className="space-y-2">
                                                <div className="whitespace-pre-wrap text-gray-900">
                                                    <div>{message.conversation_response}</div>
                                                    {message.next_question && (
                                                        <div
                                                            className="text-sm text-gray-600 border-t border-gray-100 mt-2 pt-2">
                                                            {message.next_question}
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
                    <div ref={messagesEndRef}/>
                </div>
            </div>

            <div className="p-4 mt-auto flex-shrink-0">
                <form onSubmit={handleSubmit}>
                    <div className="relative bg-white rounded-xl shadow-sm">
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
                                <div
                                    className="h-5 w-5 animate-spin rounded-full border-2 border-gray-900 border-t-transparent"/>
                            ) : (
                                <MessageCircle className="h-5 w-5"/>
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}