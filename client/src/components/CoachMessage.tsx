import React, {useState} from 'react';
import {cn} from '@/lib/utils';
import {MealComponent, MealBubbleAnswerSchema, SnapshotRequest, SnapshotResponse, BadgeExplanationRequest, BadgeExplanationResponse} from "../../../shared/schema";

// Simple markdown renderer for badge explanations
function renderMarkdown(text: string) {
    return text
        // Bold text
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        // Bullet points
        .replace(/^- (.*$)/gim, '<li>$1</li>')
        // Wrap consecutive list items in ul tags
        .replace(/(<li>.*<\/li>)/s, '<ul>$1</ul>')
        // Line breaks
        .replace(/\n/g, '<br/>');
}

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

    const meal = message.user_response.component_metrics;
    const metrics = message.user_response.component_metrics.nutritional_metrics;
    const [snapshotData, setSnapshotData] = useState<SnapshotResponse | null>(null);
    const [isLoadingSnapshot, setIsLoadingSnapshot] = useState(false);
    const [isSnapshotExpanded, setIsSnapshotExpanded] = useState(false);
    const [isMetricsExpanded, setIsMetricsExpanded] = useState(false);
    const [badgeExplanation, setBadgeExplanation] = useState<string | null>(null);
    const [isLoadingBadgeExplanation, setIsLoadingBadgeExplanation] = useState(false);

    const handleExpandClick = async () => {
        if (!authFetch || !chatId || !meal.name || isLoadingSnapshot) return;
        
        setIsLoadingSnapshot(true);
        try {
            const req: SnapshotRequest = {
                chatId: chatId,
                foodItem: meal.name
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
        if (!authFetch || !chatId || !meal.name || isLoadingBadgeExplanation) return;
        
        setIsLoadingBadgeExplanation(true);
        setBadgeExplanation(null);
        
        try {
            const req: BadgeExplanationRequest = {
                chatId: chatId,
                foodItem: meal.name,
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

    return (
        <div className="flex justify-start gap-2">
            <div className="flex flex-col items-start w-[95%]">
                {metrics && meal.portion_size !== '0' && (
                        <div className="bg-[#f0f8ff] rounded-none px-4 pt-1 pb-2 shadow-sm w-[100vw] -ml-4 -mr-4">
                            <div className="mb-1">
                                <div className="flex flex-col">
                                    <div className="flex justify-between items-center">
                                        <h3 className="font-semibold text-gray-900">{meal.name}</h3>
                                        <button 
                                            onClick={() => {
                                                if (!snapshotData && !isLoadingSnapshot) {
                                                    handleExpandClick();
                                                }
                                                setIsMetricsExpanded(!isMetricsExpanded);
                                            }}
                                            disabled={isLoadingSnapshot}
                                            className="p-1 rounded transition-colors disabled:opacity-50"
                                        >
                                            <img 
                                                src="/expand.png" 
                                                alt="Expand" 
                                                className={`w-6 h-auto transition-transform ${isMetricsExpanded ? 'rotate-180' : ''}`}
                                            />
                                        </button>
                                    </div>
                                    <span className="text-xs text-gray-700">
                                        {meal.portion_size} [{meal.measured_size}]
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
                            
                            {isMetricsExpanded && (
                                <div className="mt-1 bg-transparent rounded-lg p-0 text-xs">
                                    {isLoadingSnapshot ? (
                                        <div className="text-gray-700 mb-1 py-2">
                                            Researching {meal.name} ...
                                        </div>
                                    ) : snapshotData ? (
                                        <>
                                            <div className="text-gray-700 mb-1 py-2">{snapshotData.snapshot}</div>
                                    
                                    {snapshotData.badges.length > 0 && (
                                        <div className="flex flex-wrap gap-1 mb-2">
                                            {snapshotData.badges.map((badge, index) => {
                                                const negativeBadges = ["Portion Matters", "Sugar Bomb", "Ultra-Processed", "Filler Food", "Calorie Dense", "Hard to Stop"];
                                                const isNegative = negativeBadges.includes(badge);
                                                
                                                return (
                                                    <button
                                                        key={index}
                                                        onClick={() => handleBadgeClick(badge)}
                                                        disabled={isLoadingBadgeExplanation}
                                                        className={cn(
                                                            "inline-flex px-2 py-1 rounded-lg shadow-sm transition-colors duration-200 text-xs disabled:opacity-50 disabled:cursor-not-allowed text-gray-900 hover:text-black",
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
                                    
                                    {isLoadingBadgeExplanation && (
                                        <div className="text-xs text-gray-500 mb-2 italic">
                                            Researching explanation ...
                                        </div>
                                    )}
                                    
                                    {badgeExplanation && (
                                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-2 text-xs text-gray-700">
                                            <div 
                                                className="[&>strong]:font-bold [&>ul]:list-disc [&>ul]:ml-4 [&>ul]:mt-1 [&>li]:mb-1"
                                                dangerouslySetInnerHTML={{ __html: renderMarkdown(badgeExplanation) }}
                                            />
                                        </div>
                                    )}
                                    
                                    {(snapshotData.considerations_table.length > 0 || snapshotData.processing || snapshotData.other_considerations) && (
                                        <div className="mt-2">
                                            <div className="text-xs font-medium text-gray-700 mb-2">Key Considerations:</div>
                                            <div className="bg-white rounded-lg overflow-hidden border border-gray-200">
                                                <table className="w-full text-xs">
                                                    <tbody>
                                                        {snapshotData.processing && (
                                                            <tr className="bg-white">
                                                                <td className="px-3 py-2 font-medium text-gray-700 border-r border-gray-200 w-1/3">
                                                                    Processing
                                                                </td>
                                                                <td className="px-3 py-2 text-gray-600">
                                                                    {snapshotData.processing.summary}
                                                                </td>
                                                            </tr>
                                                        )}
                                                        {snapshotData.other_considerations?.glycemic_index && (
                                                            <tr className={snapshotData.processing ? "bg-gray-50" : "bg-white"}>
                                                                <td className="px-3 py-2 font-medium text-gray-700 border-r border-gray-200 w-1/3">
                                                                    Glycemic Index
                                                                </td>
                                                                <td className="px-3 py-2 text-gray-600">
                                                                    {snapshotData.other_considerations.glycemic_index}
                                                                </td>
                                                            </tr>
                                                        )}
                                                        {snapshotData.other_considerations?.sustainability && (
                                                            <tr className={(snapshotData.processing && snapshotData.other_considerations?.glycemic_index) || (!snapshotData.processing && !snapshotData.other_considerations?.glycemic_index) ? "bg-white" : "bg-gray-50"}>
                                                                <td className="px-3 py-2 font-medium text-gray-700 border-r border-gray-200 w-1/3">
                                                                    Sustainability
                                                                </td>
                                                                <td className="px-3 py-2 text-gray-600">
                                                                    {snapshotData.other_considerations.sustainability}
                                                                </td>
                                                            </tr>
                                                        )}
                                                        {snapshotData.other_considerations?.organic_options && (
                                                            <tr className="bg-gray-50">
                                                                <td className="px-3 py-2 font-medium text-gray-700 border-r border-gray-200 w-1/3">
                                                                    Organic Options
                                                                </td>
                                                                <td className="px-3 py-2 text-gray-600">
                                                                    {snapshotData.other_considerations.organic_options}
                                                                </td>
                                                            </tr>
                                                        )}
                                                        {snapshotData.considerations_table.map((item, index) => {
                                                            const additionalRows = [
                                                                snapshotData.processing,
                                                                snapshotData.other_considerations?.glycemic_index,
                                                                snapshotData.other_considerations?.sustainability,
                                                                snapshotData.other_considerations?.organic_options
                                                            ].filter(Boolean).length;
                                                            const adjustedIndex = additionalRows + index;
                                                            return (
                                                                <tr key={index} className={adjustedIndex % 2 === 0 ? "bg-white" : "bg-gray-50"}>
                                                                    <td className="px-3 py-2 font-medium text-gray-700 border-r border-gray-200 w-1/3">
                                                                        {item.category}
                                                                    </td>
                                                                    <td className="px-3 py-2 text-gray-600">
                                                                        {item.notes}
                                                                    </td>
                                                                </tr>
                                                            );
                                                        })}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>
                                    )}

                                    {isSnapshotExpanded && (
                                        <div className="mt-3 space-y-3">
                                            {/* Nutritional Profile */}
                                            {snapshotData.nutritional_profile && (
                                                <div>
                                                    <div className="text-xs font-medium text-gray-700 mb-2">Nutritional Profile:</div>
                                                    <div className="bg-white rounded-lg overflow-hidden border border-gray-200">
                                                        <table className="w-full text-xs">
                                                            <tbody>
                                                                {snapshotData.nutritional_profile.standard_macros.map((macro, index) => (
                                                                    <tr key={index} className={index % 2 === 0 ? "bg-white" : "bg-gray-50"}>
                                                                        <td className="px-3 py-2 font-medium text-gray-700 border-r border-gray-200 w-1/3">
                                                                            {macro.label}
                                                                        </td>
                                                                        <td className="px-3 py-2 text-gray-600">
                                                                            {macro.value}
                                                                        </td>
                                                                    </tr>
                                                                ))}
                                                                {snapshotData.nutritional_profile.macronutrient_details.map((detail, index) => {
                                                                    const totalStandardMacros = snapshotData.nutritional_profile.standard_macros.length;
                                                                    const adjustedIndex = totalStandardMacros + index;
                                                                    return (
                                                                        <tr key={`detail-${index}`} className={adjustedIndex % 2 === 0 ? "bg-white" : "bg-gray-50"}>
                                                                            <td className="px-3 py-2 font-medium text-gray-700 border-r border-gray-200 w-1/3">
                                                                                {detail.label}
                                                                            </td>
                                                                            <td className="px-3 py-2 text-gray-600">
                                                                                {detail.value}
                                                                            </td>
                                                                        </tr>
                                                                    );
                                                                })}
                                                            </tbody>
                                                        </table>
                                                    </div>
                                                </div>
                                            )}

                                            {/* Processing Details */}
                                            {snapshotData.processing && (snapshotData.processing.added_ingredients.length > 0 || snapshotData.processing.questionable_chemicals.length > 0) && (
                                                <div>
                                                    <div className="text-xs font-medium text-gray-700 mb-1">Processing Details:</div>
                                                    <div className="space-y-1">
                                                        {snapshotData.processing.added_ingredients.length > 0 && (
                                                            <div className="text-xs text-gray-600">
                                                                <span className="font-medium">Added ingredients:</span> {snapshotData.processing.added_ingredients.join(', ')}
                                                            </div>
                                                        )}
                                                        {snapshotData.processing.questionable_chemicals.length > 0 && (
                                                            <div className="text-xs text-gray-600">
                                                                <span className="font-medium">Questionable chemicals:</span> {snapshotData.processing.questionable_chemicals.join(', ')}
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            )}

                                            {/* Coaching Insight */}
                                            {snapshotData.coaching_insight && (
                                                <div>
                                                    <div className="text-xs font-medium text-gray-700 mb-1">Coaching Insight:</div>
                                                    <div className="text-xs text-gray-600 italic">{snapshotData.coaching_insight}</div>
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {/* Expand/Collapse Button */}
                                    <button
                                        onClick={() => setIsSnapshotExpanded(!isSnapshotExpanded)}
                                        className="w-full mt-3 py-2 text-xs text-gray-600 hover:text-gray-800 transition-colors flex items-center justify-center gap-1"
                                    >
                                        <img 
                                            src="/expand.png" 
                                            alt={isSnapshotExpanded ? "Collapse" : "Expand"} 
                                            className={`w-4 h-auto transition-transform ${isSnapshotExpanded ? 'rotate-180' : ''}`}
                                        />
                                        {isSnapshotExpanded ? 'Show Less' : 'Show More'}
                                    </button>
                                        </>
                                    ) : null}
                                </div>
                            )}
                        </div>
                    )}

                {message.user_response && (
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
                {renderOptionBubbles(message.user_response.next_question_answers.bubble_answers, handleOptionClick, isLoading)}
            </div>
        </div>
    );
}