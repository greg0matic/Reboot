import React, {useState} from 'react';
import {cn} from '@/lib/utils';
import {MealComponent, MealBubbleAnswerSchema, SnapshotRequest, SnapshotResponse} from "../../../shared/schema";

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

    return (
        <div className="flex justify-start gap-2">
            <div className="flex flex-col items-start w-[95%]">
                {metrics && meal.portion_size !== '0' && (
                        <div className="bg-blue_component rounded-none px-4 pt-1 pb-2 shadow-sm w-[100vw] -ml-4 -mr-4">
                            <div className="mb-1">
                                <div className="flex flex-col">
                                    <div className="flex justify-between items-center">
                                        <h3 className="font-semibold text-gray-900">{meal.name}</h3>
                                        <button 
                                            onClick={handleExpandClick}
                                            disabled={isLoadingSnapshot}
                                            className="p-1 hover:bg-white/50 rounded transition-colors disabled:opacity-50"
                                        >
                                            <img 
                                                src="/expand.png" 
                                                alt="Expand" 
                                                className="w-6 h-auto"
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
                            
                            {snapshotData && (
                                <div className="mt-3 bg-white/70 rounded-lg p-3 text-sm">
                                    <div className="font-medium text-gray-900 mb-2">{snapshotData.snapshot}</div>
                                    
                                    {snapshotData.badges.length > 0 && (
                                        <div className="flex flex-wrap gap-1 mb-2">
                                            {snapshotData.badges.map((badge, index) => (
                                                <span key={index} className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full">
                                                    {badge}
                                                </span>
                                            ))}
                                        </div>
                                    )}
                                    
                                    {snapshotData.considerations_table.length > 0 && (
                                        <div className="mt-2">
                                            <div className="text-xs font-medium text-gray-700 mb-1">Key Considerations:</div>
                                            {snapshotData.considerations_table.map((item, index) => (
                                                <div key={index} className="text-xs text-gray-600 mb-1">
                                                    <span className="font-medium">{item.category}:</span> {item.notes}
                                                </div>
                                            ))}
                                        </div>
                                    )}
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