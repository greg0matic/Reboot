import React from 'react';
import {cn} from '@/lib/utils';
import {MealComponent, MealBubbleAnswerSchema} from "../../../shared/schema";

interface CoachInterfaceProps {
    message: MealComponent;
    handleOptionClick: any;
    isLoading: boolean;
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


export function CoachMessage({message, handleOptionClick, isLoading}: CoachInterfaceProps) {

    const meal = message.user_response.component_metrics;
    const metrics = message.user_response.component_metrics.nutritional_metrics;

    return (
        <div className="flex justify-start gap-2">
            <div className="flex flex-col items-start w-[95%]">
                {metrics && meal.portion_size !== '0' && (
                        <div className="bg-blue_component rounded-none px-4 pt-1 pb-2 shadow-sm w-[100vw] -ml-4 -mr-4">
                            <div className="mb-1">
                                <div className="flex flex-col">
                                    <div className="flex justify-between items-center">
                                        <h3 className="font-semibold text-gray-900">{meal.name}</h3>
                                        <img 
                                            src="/expand.png" 
                                            alt="Expand" 
                                            className="w-8 h-auto mt-1"
                                        />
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