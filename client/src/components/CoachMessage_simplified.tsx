import React from 'react';
import { MealComponent, MealBubbleAnswerSchema } from '../../../shared/schema';

// Function to render markdown text
function renderMarkdown(text: string | undefined) {
    if (!text) return '';
    return text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
}

interface CoachInterfaceProps {
    message: MealComponent;
    handleOptionClick: (option: string) => void;
    isLoading: boolean;
    authFetch?: any;
    chatId?: string;
}

function renderOptionBubbles(answers: Array<MealBubbleAnswerSchema>, handleOptionClick: (option: string) => void, isLoading: boolean) {
    return (
        <div className="flex flex-wrap gap-2 mt-3">
            {answers.map((answer, index) => (
                <button
                    key={index}
                    onClick={() => handleOptionClick(answer.option)}
                    disabled={isLoading}
                    className={`px-3 py-2 rounded-full text-sm font-medium transition-colors ${
                        isLoading 
                            ? 'bg-gray-100 text-gray-400 cursor-not-allowed' 
                            : 'bg-blue-100 text-blue-600 hover:bg-blue-200'
                    }`}
                >
                    {answer.option} ({answer.calories} cal)
                </button>
            ))}
        </div>
    );
}

export function CoachMessage({message, handleOptionClick, isLoading}: CoachInterfaceProps) {
    return (
        <div className="rounded-xl px-4 py-3 shadow-sm bg-white">
            <div className="flex items-start gap-3">
                <div className="flex-shrink-0">
                    <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
                        <span className="text-blue-600 font-medium text-sm">C</span>
                    </div>
                </div>
                <div className="flex-1">
                    {/* Show confirmation response if available */}
                    {message.user_response?.confirmation_response && (
                        <div className="prose prose-sm max-w-none mb-3">
                            <div 
                                className="text-gray-700 leading-relaxed"
                                dangerouslySetInnerHTML={{ __html: renderMarkdown(message.user_response.confirmation_response) }}
                            />
                        </div>
                    )}

                    {/* Show component metrics if available */}
                    {message.user_response?.component_metrics && (
                        <div className="mt-3 bg-gray-50 rounded-lg p-3">
                            <div className="text-sm font-medium text-gray-800 mb-2">
                                {message.user_response.component_metrics.name}
                            </div>
                            <div className="grid grid-cols-4 gap-4 text-center text-xs">
                                <div>
                                    <div className="font-bold text-gray-800">
                                        {message.user_response.component_metrics.nutritional_metrics.calories}
                                    </div>
                                    <div className="text-gray-500">calories</div>
                                </div>
                                <div>
                                    <div className="font-bold text-gray-800">
                                        {message.user_response.component_metrics.nutritional_metrics.protein_g}g
                                    </div>
                                    <div className="text-gray-500">protein</div>
                                </div>
                                <div>
                                    <div className="font-bold text-gray-800">
                                        {message.user_response.component_metrics.nutritional_metrics.fat_g}g
                                    </div>
                                    <div className="text-gray-500">fat</div>
                                </div>
                                <div>
                                    <div className="font-bold text-gray-800">
                                        {message.user_response.component_metrics.nutritional_metrics.carbs_g}g
                                    </div>
                                    <div className="text-gray-500">carbs</div>
                                </div>
                            </div>
                            <div className="mt-2 text-xs text-gray-600">
                                Portion: {message.user_response.component_metrics.portion_size}
                            </div>
                        </div>
                    )}

                    {/* Show next question if available */}
                    {message.user_response?.next_question_answers?.next_question && (
                        <div className="mt-3">
                            <div className="text-sm text-gray-700 mb-2">
                                {message.user_response.next_question_answers.next_question}
                            </div>
                            {message.user_response.next_question_answers.bubble_answers && 
                             renderOptionBubbles(message.user_response.next_question_answers.bubble_answers, handleOptionClick, isLoading)}
                        </div>
                    )}

                    {/* Show classifications if available */}
                    {message.classifications?.component_class && message.classifications.component_class.length > 0 && (
                        <div className="mt-3 bg-blue-50 rounded-lg p-3">
                            <div className="text-xs font-medium text-gray-700 mb-2">Classifications</div>
                            <div className="space-y-1">
                                {message.classifications.component_class.map((comp, index) => (
                                    <div key={index} className="text-xs">
                                        <span className="font-medium">{comp.component_name}:</span> {comp.classification}
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}