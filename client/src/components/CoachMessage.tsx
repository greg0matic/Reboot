import React, { useState, useEffect } from 'react';
import { MealComponent, MealBubbleAnswerSchema, SnapshotRequest, SnapshotResponse, BadgeExplanationRequest, BadgeExplanationResponse } from '../../../shared/schema';
import { LoadingAnimation } from './LoadingAnimation';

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
                    {answer.option}
                </button>
            ))}
        </div>
    );
}

export function CoachMessage({message, handleOptionClick, isLoading, authFetch, chatId}: CoachInterfaceProps) {
    const [isMetricsExpanded, setIsMetricsExpanded] = useState(false);
    const [isLoadingSnapshot, setIsLoadingSnapshot] = useState(false);
    const [snapshotData, setSnapshotData] = useState<SnapshotResponse | null>(null);
    const [isLoadingBadgeExplanation, setIsLoadingBadgeExplanation] = useState(false);
    const [badgeExplanationData, setBadgeExplanationData] = useState<BadgeExplanationResponse | null>(null);

    const handleExpandClick = async () => {
        if (message.meal_metrics && !snapshotData && !isLoadingSnapshot) {
            setIsLoadingSnapshot(true);
            try {
                const req: SnapshotRequest = {
                    chatId: chatId || '',
                    meal_metrics: message.meal_metrics
                };
                
                const response = await authFetch('/api/snapshot', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(req),
                });

                if (response.ok) {
                    const data: SnapshotResponse = await response.json();
                    setSnapshotData(data);
                } else {
                    console.error('Snapshot API error:', response.status, response.statusText);
                }
            } catch (error) {
                console.error('Error fetching snapshot:', error);
            } finally {
                setIsLoadingSnapshot(false);
            }
        }
    };

    const handleBadgeExplanationClick = async () => {
        if (message.badges && !badgeExplanationData && !isLoadingBadgeExplanation) {
            setIsLoadingBadgeExplanation(true);
            try {
                const req: BadgeExplanationRequest = {
                    chatId: chatId || '',
                    badges: message.badges
                };
                
                const response = await authFetch('/api/badge-explanation', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(req),
                });

                if (response.ok) {
                    const data: BadgeExplanationResponse = await response.json();
                    setBadgeExplanationData(data);
                } else {
                    console.error('Badge explanation API error:', response.status, response.statusText);
                }
            } catch (error) {
                console.error('Error fetching badge explanation:', error);
            } finally {
                setIsLoadingBadgeExplanation(false);
            }
        }
    };

    return (
        <div className="rounded-xl px-4 py-3 shadow-sm bg-white">
            <div className="flex items-start gap-3">
                <div className="flex-shrink-0">
                    <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
                        <span className="text-blue-600 font-medium text-sm">C</span>
                    </div>
                </div>
                <div className="flex-1">
                    <div className="prose prose-sm max-w-none">
                        <div 
                            className="text-gray-700 leading-relaxed"
                            dangerouslySetInnerHTML={{ __html: renderMarkdown(message.user_response?.confirmation_response) }}
                        />
                    </div>

                    {message.badges && (
                        <div className="mt-3 flex flex-wrap gap-2">
                            {message.badges.map((badge, index) => (
                                <span
                                    key={index}
                                    className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700"
                                >
                                    {badge}
                                </span>
                            ))}
                            <button
                                onClick={handleBadgeExplanationClick}
                                disabled={isLoadingBadgeExplanation}
                                className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-600 hover:bg-gray-200 transition-colors"
                            >
                                {isLoadingBadgeExplanation ? '...' : 'Why?'}
                            </button>
                        </div>
                    )}

                    {isLoadingBadgeExplanation && (
                        <div className="mt-3">
                            <LoadingAnimation 
                                phases={['Analyzing', 'Thinking', 'Writing']}
                                totalDuration={8000}
                                textColor="text-blue-600"
                            />
                        </div>
                    )}

                    {badgeExplanationData && (
                        <div className="mt-3 bg-blue-50 rounded-lg p-3">
                            <div className="text-sm text-blue-800">
                                {badgeExplanationData.explanation}
                            </div>
                        </div>
                    )}

                    {message.meal_metrics && (
                        <div className="mt-3 bg-gray-50 rounded-lg p-3">
                            <div className="grid grid-cols-4 gap-4 text-center">
                                <div>
                                    <div className="text-lg font-bold text-gray-800">
                                        {message.meal_metrics.calories}
                                    </div>
                                    <div className="text-xs text-gray-500">calories</div>
                                </div>
                                <div>
                                    <div className="text-lg font-bold text-gray-800">
                                        {message.meal_metrics.protein}g
                                    </div>
                                    <div className="text-xs text-gray-500">protein</div>
                                </div>
                                <div>
                                    <div className="text-lg font-bold text-gray-800">
                                        {message.meal_metrics.total_fat}g
                                    </div>
                                    <div className="text-xs text-gray-500">fat</div>
                                </div>
                                <div>
                                    <div className="text-lg font-bold text-gray-800">
                                        {message.meal_metrics.total_carbs}g
                                    </div>
                                    <div className="text-xs text-gray-500">carbs</div>
                                </div>
                            </div>

                            {isMetricsExpanded && (
                                <div className="mt-3 bg-transparent rounded-lg p-0 text-xs">
                                    {isLoadingSnapshot ? (
                                        <LoadingAnimation 
                                            phases={['Researching', 'Thinking', 'Writing']}
                                            totalDuration={8000}
                                            textColor="text-blue-600"
                                        />
                                    ) : snapshotData ? (
                                        <div>
                                            {snapshotData.nutrient_efficiency && (
                                                <div className="grid grid-cols-2 gap-2 mt-2">
                                                    <div className="bg-white rounded-lg p-3 border border-gray-200">
                                                        <div className="text-xs font-medium text-gray-700 mb-2">Calorie Density</div>
                                                        <div className="font-bold text-2xl text-gray-900">{snapshotData.nutrient_efficiency.calorie_density.number}</div>
                                                        <div className="text-xs text-gray-600 mt-1">{snapshotData.nutrient_efficiency.calorie_density.relative_rating}</div>
                                                        <div className="text-xs text-gray-500 mt-1">{snapshotData.nutrient_efficiency.calorie_density.description}</div>
                                                    </div>
                                                    <div className="bg-white rounded-lg p-3 border border-gray-200">
                                                        <div className="text-xs font-medium text-gray-700 mb-2">Nutrient Density</div>
                                                        <div className="font-bold text-2xl text-gray-900">{snapshotData.nutrient_efficiency.nutrient_density.number}</div>
                                                        <div className="text-xs text-gray-600 mt-1">{snapshotData.nutrient_efficiency.nutrient_density.relative_rating}</div>
                                                        <div className="text-xs text-gray-500 mt-1">{snapshotData.nutrient_efficiency.nutrient_density.description}</div>
                                                    </div>
                                                </div>
                                            )}

                                            {snapshotData.key_nutrients && (
                                                <div className="mt-3 bg-white rounded-lg p-3 border border-gray-200">
                                                    <div className="text-xs font-medium text-gray-700 mb-2">Key Nutrients</div>
                                                    <div className="grid grid-cols-1 gap-2">
                                                        {snapshotData.key_nutrients.map((nutrient, index) => (
                                                            <div key={index} className="flex justify-between items-center">
                                                                <span className="text-xs text-gray-600">{nutrient.label}</span>
                                                                <div className="text-right">
                                                                    <span className="text-xs font-medium text-gray-900">{nutrient.value}</span>
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}

                                            {snapshotData.nutrition_facts && (
                                                <div className="mt-3 bg-white rounded-lg p-3 border border-gray-200">
                                                    <div className="text-xs font-bold text-gray-900 mb-2">Nutrition Facts</div>
                                                    <div className="border-b-2 border-gray-900 mb-2"></div>
                                                    
                                                    <div className="space-y-1">
                                                        {snapshotData.nutrition_facts.map((fact, index) => (
                                                            <div key={index} className="flex justify-between items-center">
                                                                <span className="text-xs text-gray-900 font-medium">{fact.label}</span>
                                                                <span className="text-xs text-gray-900 font-bold">{fact.value}</span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}

                                            {snapshotData.nutrition_table && (
                                                <div className="mt-3 bg-white rounded-lg p-3 border border-gray-200">
                                                    <div className="text-xs font-bold text-gray-900 mb-2">Detailed Nutrition</div>
                                                    <div className="overflow-x-auto">
                                                        <table className="w-full text-xs">
                                                            <thead>
                                                                <tr className="border-b border-gray-200">
                                                                    <th className="text-left font-medium text-gray-700 py-1">Nutrient</th>
                                                                    <th className="text-right font-medium text-gray-700 py-1">Amount</th>
                                                                    <th className="text-right font-medium text-gray-700 py-1">% DV</th>
                                                                </tr>
                                                            </thead>
                                                            <tbody>
                                                                {snapshotData.nutrition_table.map((row, index) => (
                                                                    <tr key={index} className="border-b border-gray-100">
                                                                        <td className="py-1 text-gray-900">{row.nutrient}</td>
                                                                        <td className="py-1 text-right text-gray-900">{row.amount}</td>
                                                                        <td className="py-1 text-right text-gray-900">{row.daily_value || '-'}</td>
                                                                    </tr>
                                                                ))}
                                                            </tbody>
                                                        </table>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    ) : (
                                        <div className="text-gray-500 text-center py-2">No data available</div>
                                    )}

                                    <div className="flex justify-center mt-3">
                                        <button
                                            onClick={() => {
                                                if (!snapshotData && !isLoadingSnapshot) {
                                                    handleExpandClick();
                                                }
                                                setIsMetricsExpanded(!isMetricsExpanded);
                                            }}
                                            className="text-xs text-blue-600 hover:text-blue-800 transition-colors"
                                        >
                                            {isMetricsExpanded ? 'Show Less' : 'Show More'}
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {message.user_response && (
                        <div className="rounded-xl px-4 py-2 shadow-sm mt-2 bg-gray-100">
                            <div className="space-y-2">
                                <div className="text-sm text-gray-700">
                                    <strong>Your Response:</strong> {message.user_response}
                                </div>
                            </div>
                        </div>
                    )}

                    {message.user_options && renderOptionBubbles(message.user_options, handleOptionClick, isLoading)}
                </div>
            </div>
        </div>
    );
}