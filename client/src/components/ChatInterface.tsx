import React, {useEffect, useRef, useState} from 'react';
import {cn} from '@/lib/utils';
import {NutritionMetrics} from '@/components/NutritionMetrics';
import {MessageCircle} from 'lucide-react';
import {useToast} from '@/hooks/use-toast';
import backButton from '../assets/noun-back-button-2916775.png';
import {
    ChatConsumeRequest,
    ChatPostRequest, MealChatMessage, MealComponent, MealRequest,
    MealResponse, MealType,
    NewChatRequest,
    NewChatResponse
} from "../../../shared/schema";
import {NavLink, useNavigate} from "react-router-dom";
import {ChatMessage} from "@/components/ChatMessage";
import {CoachMessage} from "@/components/CoachMessage";
import {TypingIndicator} from "@/components/ui/TypingIndicator";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Calendar } from "@/components/ui/calendar";
import {useChatCache} from "@/contexts/ChatContext";

enum LogTimeType {
    today,
    yesterday,
    calendar
}

interface ChatInterfaceProps {
    mealType: MealType;
    chatId: string;
    authFetch: any;
}

interface NutritionMetrics {
    calories: number;
    fat: number;
    protein: number;
    carbs: number;
}

// This function is kept for reference but no longer used
// We now use actual local time for all date options
function dateHourForMealType(date: Date, mealType: MealType) {
    const hours = mealType === MealType.BREAKFAST ? 8
               : mealType === MealType.LUNCH ? 12
               : 20; // 8 PM for dinner
    let ret = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    // Add the meal-specific hours
    ret.setHours(hours, 0, 0, 0);
    return ret;
}

export function ChatInterface({mealType, authFetch, chatId}: ChatInterfaceProps) {
    const [messages, setMessages] = useState<Array<MealChatMessage>>([]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const navigate = useNavigate();
    const [isLogDialogOpen, setIsLogDialogOpen] = useState(false);
    const [selectedDate, setSelectedDate] = useState<Date | null>(null);
    const [createChat, getChat] = useChatCache();

    useEffect(() => {
        setIsLoading(true);
        const r = getChat(authFetch, chatId);
        if (r.chatResponse) {
            setMessages(r.chatResponse.messages);

            // If the chat is in the cache but empty messages, we are done loading. This is a new empty chat.
            // Otherwise we need to wait for the response.
            if (r.chatResponse.messages.length === 0) {
                setIsLoading(false);
                return;
            }
        }
        let cancel = false;
        const fetchData = async function() {
            const serverChat = await r.promise;
            if (cancel) {
                return;
            }
            setMessages(serverChat.messages);
            setIsLoading(false);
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
        const componentMetrics = new Map();

        // Iterate through messages in reverse to get most recent components first
        [...messages].reverse().forEach(message => {
            if (message.mealComponent) {
                const metrics = message.mealComponent.user_response.component_metrics;
                const name = metrics.name;

                // Only add if we haven't seen this component name yet
                if (name && !componentMetrics.has(name)) {
                    componentMetrics.set(name, metrics.nutritional_metrics);
                }
            }
        });

        // Sum up metrics from our unique components
        const totals = Array.from(componentMetrics.values()).reduce((acc, metrics) => {
            return {
                calories: acc.calories + Math.round(metrics?.calories || 0),
                fat: acc.fat + Math.round(metrics?.fat_g || 0),
                protein: acc.protein + Math.round(metrics?.protein_g || 0),
                carbs: acc.carbs + Math.round(metrics?.carbs_g || 0)
            };
        }, { calories: 0, fat: 0, protein: 0, carbs: 0 });

        setMetrics(totals);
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
        const resp = await authFetch('/api/chat/post', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify(req),
        });
        const response = await resp.json() as NewChatResponse;
        setMessages(prev => [...prev, ...response.messages]);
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

    const handleLogClick = async () => {
        setIsLogDialogOpen(true);
    };

    const handleLogSubmit = async (timeType: LogTimeType) => {
        if (isLoading) return;
        setIsLoading(true);

        // Create date object using local time for all options
        let date = new Date();
        if (timeType === LogTimeType.yesterday) {
            // Create yesterday with current time
            const yesterday = new Date();
            yesterday.setDate(yesterday.getDate() - 1);
            date = yesterday;
        } else if (timeType === LogTimeType.calendar) {
            // Use selected date but keep current time
            const currentTime = new Date();
            date = new Date(selectedDate!);
            date.setHours(
                currentTime.getHours(),
                currentTime.getMinutes(),
                currentTime.getSeconds(),
                currentTime.getMilliseconds()
            );
        }
        const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;

        let req: ChatConsumeRequest = {
            chatId: chatId,
            mealType: mealType,
            date: date,
            timezone: timezone,
        };
        await authFetch('/api/chat/consume', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify(req),
        });
        navigate("/");
        setIsLogDialogOpen(false);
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
                                "inline-flex px-4 py-2 rounded-md shadow-sm transition-colors duration-200 text-left disabled:opacity-50 disabled:cursor-not-allowed text-gray-900 hover:text-black",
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

    const initialCoachMessage : MealComponent = {
        user_response: {
            confirmation_response: "What are you thinking of having?",
            component_metrics: {
            },
            next_question_answers: {
                bubble_answers: [],
                next_question: "Or ask me for some ideas"
            },
        }
    };
    return (
        <div className="flex flex-col h-[100vh] bg-white">
            <div className="bg-blue_component h-[90px] px-4 pt-6 shadow-sm flex items-center gap-4 flex-shrink-0">
                <div className="h-12 w-12 flex items-center justify-center flex-shrink-0">
                    <NavLink to="/">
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
                    {!isLoading && messages.length === 0 && <CoachMessage message={initialCoachMessage}/>}
                    {messages.map((message, i) => {
                        if (message.role === 'user') {
                            return (
                                <ChatMessage key={i} message={message}/>
                            );
                        }
                        return <CoachMessage key={i} message={message.mealComponent}
                                           handleOptionClick={handleOptionClick}
                                           isLoading={isLoading}/>
                    })}
                    {isLoading && <TypingIndicator className=''/>}
                    <div ref={messagesEndRef}/>
                </div>
            </div>

            <div className="p-4 mt-auto flex-shrink-0">
                <div className="flex gap-2">
                    <Dialog open={isLogDialogOpen} onOpenChange={setIsLogDialogOpen}>
                        <DialogTrigger asChild>
                            <button 
                                className="h-12 w-16 bg-black text-white rounded-xl shadow-sm hover:bg-gray-800 active:bg-gray-900 transform hover:scale-[0.98] active:scale-[0.97] transition-all duration-200 text-base font-semibold"
                            >
                                Log
                            </button>
                        </DialogTrigger>
                        <DialogContent>
                            <DialogHeader>
                                <DialogTitle>Select Date</DialogTitle>
                            </DialogHeader>
                            <div className="flex flex-col gap-3 py-4">
                                <button 
                                    onClick={() => {
                                        handleLogSubmit(LogTimeType.today);
                                    }} 
                                    className="w-full bg-black hover:bg-gray-900 text-white font-bold py-3 px-4 rounded"
                                >
                                    Today
                                </button>
                                <button 
                                    onClick={() => {
                                        handleLogSubmit(LogTimeType.yesterday);
                                    }} 
                                    className="w-full bg-black hover:bg-gray-900 text-white font-bold py-3 px-4 rounded"
                                >
                                    Yesterday
                                </button>
                                <button 
                                    onClick={() => {
                                        const dialogContent = document.querySelector('[role="dialog"]');
                                        if (dialogContent) {
                                            const calendar = dialogContent.querySelector('.custom-date');
                                            if (calendar) {
                                                calendar.classList.toggle('hidden');
                                            }
                                        }
                                    }} 
                                    className="w-full bg-gray-200 hover:bg-gray-300 text-gray-700 font-bold py-3 px-4 rounded"
                                >
                                    Custom Date
                                </button>
                                <div className="custom-date hidden">
                                    <Calendar 
                                        mode="single"
                                        selected={selectedDate}
                                        onSelect={setSelectedDate}
                                        className="rounded-md border"
                                    />
                                    <div className="flex justify-end mt-4">
                                        <button 
                                            onClick={() => handleLogSubmit(LogTimeType.calendar)}
                                            className={`w-full font-bold py-3 px-4 rounded ${
                                                selectedDate 
                                                ? 'bg-black hover:bg-gray-900 text-white' 
                                                : 'bg-gray-200 hover:bg-gray-300 text-gray-700'
                                            }`}
                                        >
                                            Log for Selected Date
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </DialogContent>
                    </Dialog>
                    <div className="relative bg-black rounded-xl shadow-sm flex-grow">
                        <form onSubmit={handleSubmit}>
                            <textarea
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                placeholder="..."
                                className="w-full resize-none bg-black rounded-xl pl-4 pr-12 py-3 focus:outline-none border-0 text-white placeholder-white font-semibold"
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
                                className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg disabled:opacity-50"
                            >
                                <img 
                                    src="/message_send.png" 
                                    alt="Send" 
                                    className={`h-auto w-8 transition-transform duration-1000 ${isLoading ? 'animate-spin' : ''}`}
                                />
                            </button>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
}