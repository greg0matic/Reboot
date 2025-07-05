import React, {useState} from 'react';
import {cn} from '@/lib/utils';
import {MealBubbleAnswerSchema, MealComponent, SnapshotRequest, SnapshotResponse, BadgeExplanationRequest, BadgeExplanationResponse} from "../../../shared/schema";
import {LoadingAnimation} from './ui/LoadingAnimation';
import {Snapshot} from "@/components/Snapshot";

interface CoachInterfaceProps {
    message: MealComponent;
    handleOptionClick: any;
    isLoading: boolean;
    authFetch?: any;
    chatId?: string;
}

function renderOptionBubbles(answers: Array<MealBubbleAnswerSchema>, handleOptionClick, isLoading: boolean) {
    return (
        <div className="flex flex-wrap justify-end gap-2 mt-2">
            {answers.map((answer, index) => {
                // Extract calories from parentheses for all answers
                const calories = answers.map(a => {
                    return a.calories;
                });

                // Find max calories
                const maxCalories = Math.max(...calories);

                // Check if current answer has max calories
                const currentCalories = calories[index];
                const isHighestCalorie = currentCalories === maxCalories && currentCalories > 0;

                return (
                    <button
                        key={`answer-${index}`}
                        onClick={() => handleOptionClick(typeof answer === 'string' ? answer : answer.option)}
                        disabled={isLoading}
                        className={cn(
                            "inline-flex px-4 py-2 rounded-lg shadow-sm transition-colors duration-200 text-left disabled:opacity-50 disabled:cursor-not-allowed text-gray-900 hover:text-black",
                            answer.option === "None"
                                ? "bg-gradient-to-r from-gray-100 to-gray-200 hover:from-gray-200 hover:to-gray-300"
                                : isHighestCalorie
                                    ? "bg-gradient-to-r from-red-50 to-red-100 hover:from-red-100 hover:to-red-200"
                                    : "bg-gradient-to-r from-blue-50 to-blue-100 hover:from-blue-100 hover:to-blue-200"
                        )}
                    >
                        {answer.option === "None" || answer.calories === -1 ? answer.option : `${answer.option} (${answer.calories})`}
                    </button>
                );
            })}
        </div>
    );
}


export function CoachMessage({message, handleOptionClick, isLoading, authFetch, chatId}: CoachInterfaceProps) {

    const meal = message.user_response?.component_metrics || {};
    const metrics = message.user_response?.component_metrics?.nutritional_metrics;
    const [snapshotData, setSnapshotData] = useState<SnapshotResponse | null>(null);
    const [isLoadingSnapshot, setIsLoadingSnapshot] = useState(false);
    const [isMetricsExpanded, setIsMetricsExpanded] = useState(false);
    const [badgeExplanation, setBadgeExplanation] = useState<string | null>(null);
    const [clickedBadge, setClickedBadge] = useState<string | null>(null);
    const [isLoadingBadgeExplanation, setIsLoadingBadgeExplanation] = useState(false);


    const handleExpandClick = async () => {
        if (!authFetch || !chatId || !meal.name || isLoadingSnapshot) return;

        setIsLoadingSnapshot(true);

        try {
            const req: SnapshotRequest = {
                chatId: chatId,
                foodItem: meal.name || ''
            };

            const response = await authFetch('/api/snapshot', {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify(req),
            });

            if (!response.ok) {
                throw new Error(`Snapshot request failed: ${response.status}`);
            }

            const data: SnapshotResponse = await response.json();
            setSnapshotData(data);
        } catch (error) {
            console.error('Error fetching snapshot:', error);
        } finally {
            setIsLoadingSnapshot(false);
        }
    };

    const handleBadgeClick = async (badge: string) => {
        if (isLoadingBadgeExplanation) return;

        setIsLoadingBadgeExplanation(true);
        setBadgeExplanation(null);
        setClickedBadge(badge);

        try {
            const req: BadgeExplanationRequest = {
                chatId: chatId || '',
                foodItem: meal.name || '',
                badge: badge
            };

            const response = await authFetch('/api/badge-explanation', {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify(req),
            });

            if (!response.ok) {
                throw new Error(`Badge explanation request failed: ${response.status}`);
            }

            const data: BadgeExplanationResponse = await response.json();
            setBadgeExplanation(data.explanation);
        } catch (error) {
            console.error('Error fetching badge explanation:', error);
        } finally {
            setIsLoadingBadgeExplanation(false);
        }
    };

    const renderMarkdown = (text: string) => {
        return text
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/\*(.*?)\*/g, '<em>$1</em>')
            .replace(/- (.*?)(?=\n|$)/g, '<li>$1</li>')
            .replace(/(<li>.*<\/li>)/s, '<ul>$1</ul>')
            .replace(/\n\n/g, '<br><br>')
            .replace(/\n/g, '<br>');
    };

    return (
        <div className="flex justify-start gap-2">
            <div className="flex flex-col items-start w-[95%]">
                {metrics && meal.portion_size && meal.portion_size !== '0' && (
                    <div className="bg-[#f0f8ff] rounded-none px-4 pt-1 pb-2 shadow-sm w-[100vw] -ml-4 -mr-4">
                        <div className="mb-1">
                            <div className="flex flex-col">
                                <div className="flex justify-between items-center">
                                    <h3 className="font-semibold text-gray-900">{meal.name}</h3>
                                </div>
                                <span className="text-xs text-gray-700">
                                        {meal.portion_size} ({meal.measured_size})
                                    </span>
                            </div>
                        </div>
                        <div className="grid grid-cols-4 gap-2 mt-2 text-center">
                            <div className="bg-white rounded-lg p-2">
                                <div
                                    className="font-semibold text-gray-900">{Math.round(metrics.calories)}</div>
                                <div className="text-xs text-gray-500">cal</div>
                            </div>
                            <div className="bg-white rounded-lg p-2">
                                <div
                                    className="font-semibold text-gray-900">{Math.round(metrics.fat_g)}g
                                </div>
                                <div className="text-xs text-gray-500">fat</div>
                            </div>
                            <div className="bg-white rounded-lg p-2">
                                <div
                                    className="font-semibold text-gray-900">{Math.round(metrics.protein_g)}g
                                </div>
                                <div className="text-xs text-gray-500">protein</div>
                            </div>
                            <div className="bg-white rounded-lg p-2">
                                <div
                                    className="font-semibold text-gray-900">{Math.round(metrics.carbs_g)}g
                                </div>
                                <div className="text-xs text-gray-500">carbs</div>
                            </div>
                        </div>

                        {/* Badges display below meal metrics */}
                        {meal.badges && meal.badges.length > 0 && (
                            <div className="mt-3 flex flex-wrap gap-1">
                                {meal.badges.map((badge, index) => {
                                    const negativeBadges = ["Sugar Bomb", "Ultra-Processed", "Filler Food", "Calorie Dense", "Hard to Stop", "Portion Matters"];
                                    const isNegative = negativeBadges.includes(badge);
                                    
                                    return (
                                        <button
                                            key={index}
                                            onClick={() => handleBadgeClick(badge)}
                                            disabled={isLoadingBadgeExplanation}
                                            className={cn(
                                                "inline-flex px-2 py-1 rounded-lg shadow-sm text-xs text-gray-900 transition-colors cursor-pointer disabled:opacity-50",
                                                isNegative
                                                    ? "bg-gradient-to-r from-red-50 to-red-100 hover:from-red-100 hover:to-red-200"
                                                    : "bg-gradient-to-r from-blue-50 to-blue-100 hover:from-blue-100 hover:to-blue-200"
                                            )}
                                        >
                                            {badge}
                                        </button>
                                    );
                                })}
                            </div>
                        )}

                        {/* Badge explanation display */}
                        {badgeExplanation && (
                            <div className={cn(
                                "rounded-lg p-3 mt-3 text-xs text-gray-700 relative",
                                (() => {
                                    const negativeBadges = ["Portion Matters", "Sugar Bomb", "Ultra-Processed", "Filler Food", "Calorie Dense", "Hard to Stop"];
                                    const isNegativeBadge = clickedBadge && negativeBadges.includes(clickedBadge);

                                    return isNegativeBadge
                                        ? "bg-red-50 border border-red-200"
                                        : "bg-blue-50 border border-blue-200";
                                })()
                            )}>
                                <button
                                    onClick={() => {
                                        setBadgeExplanation(null);
                                        setClickedBadge(null);
                                    }}
                                    className={cn(
                                        "absolute top-2 right-2 p-1 rounded transition-colors",
                                        (() => {
                                            const negativeBadges = ["Portion Matters", "Sugar Bomb", "Ultra-Processed", "Filler Food", "Calorie Dense", "Hard to Stop"];
                                            const isNegativeBadge = clickedBadge && negativeBadges.includes(clickedBadge);

                                            return isNegativeBadge
                                                ? "hover:bg-red-100"
                                                : "hover:bg-blue-100";
                                        })()
                                    )}
                                >
                                    <img
                                        src="/close_icon.png"
                                        alt="Close"
                                        className="w-4 h-4"
                                    />
                                </button>
                                <div
                                    className="[&>strong]:font-bold [&>ul]:list-disc [&>ul]:ml-4 [&>ul]:mt-2 [&>li]:mb-1 pr-6"
                                    dangerouslySetInnerHTML={{__html: renderMarkdown(badgeExplanation)}}
                                />
                            </div>
                        )}

                        {/* Confirmation response inside meal metrics card */}
                        {message.user_response && (
                            <div className="mt-3 text-gray-900 text-sm">
                                {message.user_response.confirmation_response}
                            </div>
                        )}

                        {/* Expand button at bottom right */}
                        <div className="flex justify-end">
                            <button
                                onClick={() => {
                                    if (!snapshotData && !isLoadingSnapshot) {
                                        handleExpandClick();
                                    }
                                    setIsMetricsExpanded(!isMetricsExpanded);
                                }}
                                disabled={isLoadingSnapshot}
                                className="py-2 text-xs text-gray-600 hover:text-gray-800 transition-colors flex items-center gap-1 disabled:opacity-50"
                            >
                                <img
                                    src="/expand.png"
                                    alt={isMetricsExpanded ? "Collapse" : "Expand"}
                                    className={`w-4 h-auto transition-transform ${isMetricsExpanded ? 'rotate-180' : ''}`}
                                />
                                {isMetricsExpanded ? 'Show Less' : 'More'}
                            </button>
                        </div>

                        {isMetricsExpanded && (
                            <div className="mt-1 bg-transparent rounded-lg p-0 text-xs">
                                {isLoadingSnapshot && (
                                    <LoadingAnimation
                                        phases={['Researching', 'Thinking', 'Writing']}
                                        totalDuration={8000}
                                        textColor="text-blue-600"
                                    />
                                )}

                                {snapshotData && <Snapshot snapshot={snapshotData} chatId={chatId} authFetch={authFetch}
                                                           mealName={meal.name}/>}
                            </div>
                        )}
                    </div>
                )}

                {/* Show regular response card only when there are no meal metrics */}
                {message.user_response && (!metrics || !meal.portion_size || meal.portion_size === '0') && (
                    <div className="rounded-xl px-4 py-2 shadow-sm mt-2 bg-[#E5E7EB]">
                        <div className="space-y-2">
                            <div className="whitespace-pre-wrap text-gray-900">
                                <div>{message.user_response.confirmation_response}</div>
                                {message.user_response.next_question_answers && (
                                    <div
                                        className="text-sm text-gray-600 border-t border-gray-100 mt-2 pt-2">
                                        {message.user_response.next_question_answers.next_question}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* Show next question in separate card when meal metrics exist */}
                {message.user_response && metrics && meal.portion_size && meal.portion_size !== '0' && message.user_response.next_question_answers && (
                    <div className="rounded-xl px-4 py-2 shadow-sm mt-2 bg-[#E5E7EB]">
                        <div className="space-y-2">
                            <div className="whitespace-pre-wrap text-gray-900">
                                <div className="text-sm text-gray-600">
                                    {message.user_response.next_question_answers.next_question}
                                </div>
                            </div>
                        </div>
                    </div>
                )}
                {renderOptionBubbles(message.user_response.next_question_answers.bubble_answers, handleOptionClick, isLoading)}
            </div>
        </div>
    );
}
