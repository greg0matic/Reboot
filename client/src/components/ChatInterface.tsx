import React, {useEffect, useRef, useState} from 'react';
import {cn, isIOS} from '@/lib/utils';
import {NutritionMetrics} from '@/components/NutritionMetrics';
import {MessageCircle} from 'lucide-react';
import {useToast} from '@/hooks/use-toast';
import {IOSTopBar} from '@/components/ui/IOSTopBar';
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
import { MealNotesRequest, MealNotesResponse } from "../../../shared/schema";

enum LogTimeType {
    today,
    yesterday,
    calendar
}

interface ChatInterfaceProps {
    mealType: MealType;
    chatId: string;
    authFetch: any;
    selectedDate: Date;
}

interface NutritionMetrics {
    calories: number;
    fat: number;
    protein: number;
    carbs: number;
}



export function ChatInterface({mealType, authFetch, chatId, selectedDate}: ChatInterfaceProps) {
    const [messages, setMessages] = useState<Array<MealChatMessage>>([]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isRecording, setIsRecording] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const voiceRecorderRef = useRef<VoiceRecorderRef>(null);
    const navigate = useNavigate();
    const [isLogDialogOpen, setIsLogDialogOpen] = useState(false);
    const [selectedDateState, setSelectedDateState] = useState<Date | null>(selectedDate);
    const [createChat, getChat] = useChatCache();
    const [mealNotes, setMealNotes] = useState<MealNotesResponse | null>(null);
    const [isLoadingNotes, setIsLoadingNotes] = useState(false);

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

        // Reset textarea height when input is cleared
        setTimeout(() => {
            const textarea = document.querySelector('textarea');
            if (textarea) {
                textarea.style.height = '45px';
            }
        }, 0);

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
        if (isLoading || isLoadingNotes) {
            console.log('Already loading, skipping request');
            return;
        }

        console.log('Starting meal notes generation...');
        setIsLoadingNotes(true);

        try {
            // Generate meal notes first
            const notesReq: MealNotesRequest = {
                chatId: chatId,
            };

            const notesResponse = await authFetch('/api/chat/meal-notes', {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify(notesReq),
            });

            if (!notesResponse.ok) {
                const errorText = await notesResponse.text();
                console.error('Meal notes error response:', errorText);
                throw new Error(`Failed to generate meal notes: ${notesResponse.status}`);
            }

            const responseText = await notesResponse.text();
            console.log('Meal notes response text:', responseText);

            let notes: MealNotesResponse;
            try {
                notes = JSON.parse(responseText) as MealNotesResponse;
            } catch (parseError) {
                console.error('JSON parse error:', parseError);
                console.error('Response text that failed to parse:', responseText);
                throw new Error('Failed to parse meal notes response');
            }
            setMealNotes(notes);
            setIsLogDialogOpen(true);
        } catch (error) {
            console.error('Error generating meal notes:', error);
        } finally {
            setIsLoadingNotes(false);
        }
    };

    const handleConfirmLog = async () => {
        if (isLoading) {
            console.log('Already loading, skipping request');
            return;
        }

        console.log('Starting log request...');
        setIsLoading(true);

        try {
            const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
            console.log('Preparing request with timezone:', timezone);

            const req: ChatConsumeRequest = {
                chatId: chatId,
                mealType: mealType,
                date: selectedDate,
                timezone: timezone,
            };

            console.log('Sending request:', req);
            const response = await authFetch('/api/chat/consume', {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify(req),
            });

            console.log('Received response:', response.status);
            if (!response.ok) {
                throw new Error(`Failed to log meal: ${response.status}`);
            }

            // Convert selectedDate to proper Date object before passing
            const dateToPass = selectedDate instanceof Date ? selectedDate : new Date(selectedDate);
            navigate("/", { state: { selectedDate: dateToPass } });
        } catch (error) {
            console.error('Error logging meal:', error);
        } finally {
            console.log('Resetting loading state');
            setIsLoading(false);
            setIsLogDialogOpen(false);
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
                bubble_answers: [
                    { option: 'High protein', calories: -1 },
                    { option: 'Low fat', calories: -1 },
                    { option: 'Low carbs', calories: -1 },
                    { option: 'Keto friendly', calories: -1 },
                  ],
                next_question: "Or ask me for some ideas that are:"
            },
        }
    };

    const handleLogMeal = async (logTimeType: LogTimeType) => {
        if (isLoading) {
            console.log('Already loading, skipping request');
            return;
        }

        console.log('Starting log request...');
        setIsLoading(true);

        try {
            let dateToLog: Date | null = null;

            if (logTimeType === LogTimeType.today) {
                dateToLog = new Date();
            } else if (logTimeType === LogTimeType.yesterday) {
                const today = new Date();
                dateToLog = new Date(today.setDate(today.getDate() - 1));
            } else if (logTimeType === LogTimeType.calendar && selectedDateState) {
                dateToLog = selectedDateState;
            }

            if (!dateToLog) {
                console.error('No date selected for logging.');
                return;
            }

            const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
            console.log('Preparing request with timezone:', timezone);

            const req: ChatConsumeRequest = {
                chatId: chatId,
                mealType: mealType,
                date: dateToLog,
                timezone: timezone,
            };

            console.log('Sending request:', req);
            const response = await authFetch('/api/chat/consume', {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify(req),
            });

            console.log('Received response:', response.status);
            if (!response.ok) {
                throw new Error(`Failed to log meal: ${response.status}`);
            }

            // Convert dateToLog to proper Date object before passing
            const dateToPass = dateToLog instanceof Date ? dateToLog : new Date(dateToLog);
            navigate("/", { state: { selectedDate: dateToPass } });
        } catch (error) {
            console.error('Error logging meal:', error);
        } finally {
            console.log('Resetting loading state');
            setIsLoading(false);
            setIsLogDialogOpen(false);
        }
    };

    return (
        <div className="flex flex-col h-[100vh] bg-white">
            {isIOS() && <IOSTopBar
                onBack={() => navigate('/')} 
                title={`Add ${mealType.charAt(0).toUpperCase() + mealType.slice(1)}`}
                floating={false}
            />}
            <div className="h-[70px] px-4 pt-0 shadow-sm flex items-center gap-4 flex-shrink-0" style={{backgroundColor: '#F0F8FF'}}>
                <div className="flex-1">
                    <NutritionMetrics metrics={{
                        calories: metrics.calories,
                        fat_g: metrics.fat,
                        protein_g: metrics.protein,
                        carbs_g: metrics.carbs
                    }}/>
                </div>
                <button 
                    onClick={isLogDialogOpen ? handleConfirmLog : handleLogClick}
                    disabled={isLoadingNotes || (isLogDialogOpen && isLoading)}
                    className="h-12 w-16 bg-black text-white rounded-xl shadow-sm hover:bg-gray-800 active:bg-gray-900 transform hover:scale-[0.98] active:scale-[0.97] transition-all duration-200 text-base font-semibold disabled:opacity-50"
                >
                    {isLoadingNotes ? '...' : (isLogDialogOpen && isLoading) ? 'Saving' : 'Log'}
                </button>
            </div>

            {/* Expanded Meal Notes Section */}
            {isLogDialogOpen && mealNotes && (
                <div className="px-4 pb-2 shadow-sm border-b border-gray-200" style={{backgroundColor: '#F0F8FF'}}>
                    <div className="space-y-2">
                        <div>
                            <h3 className="font-semibold text-sm text-gray-900">{mealNotes.meal_name}</h3>
                            <div className="flex items-center gap-2 mt-0.5 mb-0">
                                {/* <span className="text-sm text-gray-600 font-bold">Rating:</span> */}
                                <div className="flex leading-none">
                                    {Array.from({length: 5}, (_, i) => (
                                        <span key={i} className={`text-3xl leading-none ${i < mealNotes.day_rating ? "text-[#3B6BF9]" : "text-gray-300"}`}>★</span>
                                    ))}
                                </div>
                            </div>
                        </div>

                        <div className="text-xs text-gray-600 mb-2">
                            {mealNotes.insight_summary}
                        </div>

                        <div className="bg-white rounded-lg overflow-hidden border border-gray-200">
                            <table className="w-full text-xs">
                                <tbody>
                                    {mealNotes.positives.length > 0 && (
                                        <tr className="bg-white">
                                            <td className="px-3 py-2 text-gray-600">
                                                <div className="font-medium text-gray-700 mb-1">Positives</div>
                                                <div className="space-y-1">
                                                    {mealNotes.positives.map((positive, i) => (
                                                        <div key={i} className="flex">
                                                            <span className="mr-2 flex-shrink-0">•</span>
                                                            <span>{positive}</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            </td>
                                        </tr>
                                    )}
                                    {mealNotes.negatives.length > 0 && (
                                        <tr style={{backgroundColor: '#F3F4F6'}}>
                                            <td className="px-3 py-2 text-gray-600">
                                                <div className="font-medium text-gray-700 mb-1">Areas for Improvement</div>
                                                <div className="space-y-1">
                                                    {mealNotes.negatives.map((negative, i) => (
                                                        <div key={i} className="flex">
                                                            <span className="mr-2 flex-shrink-0">•</span>
                                                            <span>{negative}</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {mealNotes.improvement_suggestions.length > 0 && (
                            <div className="mt-4">
                                <h4 className="font-medium text-gray-700 mb-2">Suggestions</h4>
                                <div className="bg-white rounded-lg overflow-hidden border border-gray-200">
                                    <table className="w-full text-xs">
                                        <tbody>
                                            {mealNotes.improvement_suggestions.map((suggestion, i) => (
                                                <tr key={i} className="bg-white" style={i % 2 === 1 ? {backgroundColor: '#F3F4F6'} : {}}>
                                                    <td className="px-3 py-2 text-gray-600">
                                                        <div className="font-medium text-gray-700 mb-1">{suggestion.suggestion}</div>
                                                        <div>{suggestion.reason}</div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}

                        <div className="flex justify-end gap-2 mt-4">
                            <button
                                onClick={() => setIsLogDialogOpen(false)}
                                className="h-12 px-6 bg-gray-400 text-white rounded-xl shadow-sm hover:bg-gray-500 active:bg-gray-600 transform hover:scale-[0.98] active:scale-[0.97] transition-all duration-200 text-base font-semibold"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleConfirmLog}
                                disabled={isLoading}
                                className="h-12 px-6 bg-black text-white rounded-xl shadow-sm hover:bg-gray-800 active:bg-gray-900 transform hover:scale-[0.98] active:scale-[0.97] transition-all duration-200 text-base font-semibold disabled:opacity-50"
                            >
                                {isLoading ? 'Saving' : 'Log'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <div className="flex-1 overflow-y-auto">
                <div className="h-full px-4 py-2 space-y-2">
                    {!isLoading && messages.length === 0 && <CoachMessage message={initialCoachMessage} handleOptionClick={handleOptionClick} isLoading={isLoading} authFetch={authFetch} chatId={chatId}/>}
                    {messages.map((message, i) => {
                        if (message.role === 'user') {
                            return (
                                <ChatMessage key={i} message={message}/>
                            );
                        }
                        return <CoachMessage key={i} message={message.mealComponent}
                                           handleOptionClick={handleOptionClick}
                                           isLoading={isLoading}
                                           authFetch={authFetch}
                                           chatId={chatId}/>
                    })}
                    {isLoading && <TypingIndicator className=''/>}
                    <div ref={messagesEndRef}/>
                </div>
            </div>

            <div className="p-4 mt-auto flex-shrink-0">
                <div className="flex gap-2">

                    <div className="flex-grow relative">
                        <form onSubmit={handleSubmit} className="w-full">
                            <textarea
                                value={input}
                                onChange={(e) => {
                                    setInput(e.target.value);
                                    e.target.style.height = '45px';
                                    const scrollHeight = e.target.scrollHeight;
                                    e.target.style.height = `${scrollHeight}px`;
                                }}
                                placeholder={isRecording ? "Listening" : "..."}
                                className={`w-full bg-white rounded-xl pl-4 ${isRecording ? 'pr-20' : 'pr-16'} py-3 focus:outline-none border border-gray-200 text-gray-900 placeholder-gray-500 overflow-hidden ${
                                  isRecording ? 'relative [&::placeholder]:animate-[wave_1.5s_ease-in-out_infinite]' : ''
                                }`}
                                style={{ height: '45px', minHeight: '45px', resize: 'none' }}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' && !e.shiftKey) {
                                        e.preventDefault();
                                        handleSubmit(e);
                                    }
                                }}
                            />
                            <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-0">
                              {!isRecording ? (
                                <>
                                  <button
                                    onClick={() => setIsRecording(true)}
                                    className="p-0.5"
                                  >
                                    <img 
                                      src={`${import.meta.env.BASE_URL}microphone_black.png`}
                                      alt="Start Recording" 
                                      className="h-auto w-4"
                                    />
                                  </button>
                                  <button
                                    type="submit"
                                    disabled={isLoading}
                                    className="p-1 rounded-lg disabled:opacity-50"
                                  >
                                    <img 
                                      src={`${import.meta.env.BASE_URL}up_arrow.png`} 
                                      alt="Send" 
                                      className="h-auto w-8"
                                    />
                                  </button>
                                </>
                              ) : (
                                <>
                                  <button
                                    onClick={() => {
                                      setIsRecording(false);
                                      setInput('');
                                    }}
                                    className="p-1.5"
                                  >
                                    <img 
                                      src={`${import.meta.env.BASE_URL}erase.png`}
                                      alt="Erase" 
                                      className="h-5 w-5"
                                    />
                                  </button>
                                  <button
                                    onClick={() => {
                                      setIsRecording(false);
                                      voiceRecorderRef.current?.stopRecording(true);
                                    }}
                                    className="p-1.5"
                                  >
                                    <img 
                                      src={`${import.meta.env.BASE_URL}accept.png`}
                                      alt="Accept" 
                                      className="h-5 w-5"
                                    />
                                  </button>
                                </>
                              )}
                              <VoiceRecorder 
                                ref={voiceRecorderRef}
                                onTranscription={(text, accepted) => {
                                  if (accepted) {
                                    console.log('Accepting transcribed text:', text);
                                    setInput(text);
                                    setTimeout(() => {
                                      const textarea = document.querySelector('textarea');
                                      if (textarea) {
                                        textarea.style.height = '45px';
                                        textarea.style.height = `${textarea.scrollHeight}px`;
                                      }
                                    }, 0);
                                  }
                                }}
                                isRecording={isRecording}
                                onStartRecording={() => {}}
                                onStopRecording={() => {}}
                                onRecordingStart={() => {}}
                                onRecordingStop={() => {}}
                              />
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
}

import { VoiceRecorder, VoiceRecorderRef } from './VoiceRecorder';