import React, {useState} from 'react';
import {cn} from '@/lib/utils';
import {MealComponent, MealBubbleAnswerSchema, SnapshotRequest, SnapshotResponse, BadgeExplanationRequest, BadgeExplanationResponse} from "../../../shared/schema";

// Simple markdown renderer for badge explanations
function renderMarkdown(text: string) {
    return text
        // Remove multiple consecutive newlines (blank lines)
        .replace(/\n\s*\n/g, '\n')
        // Bold text
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        // Bullet points
        .replace(/^- (.*$)/gim, '<li>$1</li>')
        // Wrap consecutive list items in ul tags
        .replace(/(<li>.*?<\/li>(?:\s*<li>.*?<\/li>)*)/gs, '<ul>$1</ul>')
        // Line breaks (only single newlines now)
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
    const [clickedBadge, setClickedBadge] = useState<string | null>(null);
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
        setClickedBadge(badge);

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

                                    {snapshotData.coaching_insight && (
                                        <div className="text-xs text-gray-600 italic mb-2">{snapshotData.coaching_insight}</div>
                                    )}

                                    {isLoadingBadgeExplanation && (
                                        <div className="text-xs text-gray-500 mb-2 italic">
                                            Researching explanation ...
                                        </div>
                                    )}

                                    {badgeExplanation && (
                                        <div className={cn(
                                            "rounded-lg p-3 mb-2 text-xs text-gray-700 relative",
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
                                                        {/* Macro Role first if it exists */}
                                                        {snapshotData.considerations_table
                                                            .filter(item => item.category.toLowerCase().includes('macro'))
                                                            .map((item, index) => (
                                                                <tr key={`macro-${index}`} className="bg-white">
                                                                    <td className="px-3 py-2 font-medium text-gray-700 border-r border-gray-200 w-1/3">
                                                                        {item.category}
                                                                    </td>
                                                                    <td className="px-3 py-2 text-gray-600">
                                                                        {item.notes}
                                                                    </td>
                                                                </tr>
                                                            ))}
                                                        {snapshotData.processing && (
                                                            <tr className={snapshotData.considerations_table.some(item => item.category.toLowerCase().includes('macro')) ? "bg-gray-50" : "bg-white"}>
                                                                <td className="px-3 py-2 font-medium text-gray-700 border-r border-gray-200 w-1/3">
                                                                    Processing
                                                                </td>
                                                                <td className="px-3 py-2 text-gray-600">
                                                                    {snapshotData.processing.summary}
                                                                </td>
                                                            </tr>
                                                        )}
                                                        {snapshotData.other_considerations?.glycemic_impact && (
                                                            <tr className={(() => {
                                                                const previousRows = [
                                                                    snapshotData.considerations_table.some(item => item.category.toLowerCase().includes('macro')),
                                                                    snapshotData.processing
                                                                ].filter(Boolean).length;
                                                                return previousRows % 2 === 0 ? "bg-white" : "bg-gray-50";
                                                            })()}>
                                                                <td className="px-3 py-2 font-medium text-gray-700 border-r border-gray-200 w-1/3">
                                                                    Glycemic Impact
                                                                </td>
                                                                <td className="px-3 py-2 text-gray-600">
                                                                    {snapshotData.other_considerations.glycemic_impact}
                                                                </td>
                                                            </tr>
                                                        )}
                                                        {/* Other considerations excluding Positives, Limitations, and macro role */}
                                                        {snapshotData.considerations_table
                                                            .filter(item => 
                                                                !item.category.toLowerCase().includes('macro') &&
                                                                !item.category.toLowerCase().includes('positive') &&
                                                                !item.category.toLowerCase().includes('limitation')
                                                            )
                                                            .map((item, index) => {
                                                                const previousRows = [
                                                                    snapshotData.considerations_table.some(item => item.category.toLowerCase().includes('macro')),
                                                                    snapshotData.processing,
                                                                    snapshotData.other_considerations?.glycemic_impact
                                                                ].filter(Boolean).length;
                                                                const adjustedIndex = previousRows + index;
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
                                                        {/* Sustainability and Organic at the bottom */}
                                                        {snapshotData.other_considerations?.sustainability && (
                                                            <tr className={(() => {
                                                                const previousRows = [
                                                                    snapshotData.considerations_table.some(item => item.category.toLowerCase().includes('macro')),
                                                                    snapshotData.processing,
                                                                    snapshotData.other_considerations?.glycemic_impact,
                                                                    ...snapshotData.considerations_table.filter(item => 
                                                                        !item.category.toLowerCase().includes('macro') &&
                                                                        !item.category.toLowerCase().includes('limitation') &&
                                                                        (item.category.toLowerCase().includes('help') || item.category.toLowerCase().includes('positive'))
                                                                    ),
                                                                    ...snapshotData.considerations_table.filter(item => 
                                                                        !item.category.toLowerCase().includes('macro') &&
                                                                        !item.category.toLowerCase().includes('positive') &&
                                                                        !item.category.toLowerCase().includes('limitation') &&
                                                                        !item.category.toLowerCase().includes('help')
                                                                    )
                                                                ].filter(Boolean).length;
                                                                return previousRows % 2 === 0 ? "bg-white" : "bg-gray-50";
                                                            })()}>
                                                                <td className="px-3 py-2 font-medium text-gray-700 border-r border-gray-200 w-1/3">
                                                                    Sustainability
                                                                </td>
                                                                <td className="px-3 py-2 text-gray-600">
                                                                    {snapshotData.other_considerations.sustainability}
                                                                </td>
                                                            </tr>
                                                        )}
                                                        {snapshotData.other_considerations?.organic_options && (
                                                            <tr className={(() => {
                                                                const previousRows = [
                                                                    snapshotData.considerations_table.some(item => item.category.toLowerCase().includes('macro')),
                                                                    snapshotData.processing,
                                                                    snapshotData.other_considerations?.glycemic_impact,
                                                                    ...snapshotData.considerations_table.filter(item => 
                                                                        !item.category.toLowerCase().includes('macro') &&
                                                                        !item.category.toLowerCase().includes('limitation') &&
                                                                        (item.category.toLowerCase().includes('help') || item.category.toLowerCase().includes('positive'))
                                                                    ),
                                                                    ...snapshotData.considerations_table.filter(item => 
                                                                        !item.category.toLowerCase().includes('macro') &&
                                                                        !item.category.toLowerCase().includes('positive') &&
                                                                        !item.category.toLowerCase().includes('limitation') &&
                                                                        !item.category.toLowerCase().includes('help')
                                                                    ),
                                                                    snapshotData.other_considerations?.sustainability
                                                                ].filter(Boolean).length;
                                                                return previousRows % 2 === 0 ? "bg-white" : "bg-gray-50";
                                                            })()}>
                                                                <td className="px-3 py-2 font-medium text-gray-700 border-r border-gray-200 w-1/3">
                                                                    Organic Options
                                                                </td>
                                                                <td className="px-3 py-2 text-gray-600">
                                                                    {snapshotData.other_considerations.organic_options}
                                                                </td>
                                                            </tr>
                                                        )}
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
                                                    <div className="text-xs font-medium text-gray-700 mb-2 flex justify-between items-center">
                                                        <span>Nutritional Profile:</span>
                                                        <span className="text-xs text-gray-500 font-normal">
                                                            {snapshotData.nutritional_profile.serving_size.portion_size} ({snapshotData.nutritional_profile.serving_size.measured_size})
                                                        </span>
                                                    </div>
                                                    <div className="bg-white rounded-lg overflow-hidden border border-gray-200">
                                                        <table className="w-full text-xs">
                                                            <tbody>
                                                                {(() => {
                                                                    let rowIndex = 0;
                                                                    const allItems = [...snapshotData.nutritional_profile.standard_macros, ...snapshotData.nutritional_profile.macronutrient_details];

                                                                    // Group items by category
                                                                    const basicItems = allItems.filter(item => 
                                                                        ['Calories', 'Protein'].includes(item.label)
                                                                    );

                                                                    const fatItems = allItems.filter(item => 
                                                                        item.label.toLowerCase().includes('fat')
                                                                    );

                                                                    const carbItems = allItems.filter(item => 
                                                                        ['Total Carbs', 'Fiber', 'Total Sugars', 'Added Sugar'].includes(item.label)
                                                                    );

                                                                    const vitaminMineralItems = allItems.filter(item => 
                                                                        !['Calories', 'Protein'].includes(item.label) &&
                                                                        !item.label.toLowerCase().includes('fat') &&
                                                                        !['Total Carbs', 'Fiber', 'Total Sugars', 'Added Sugar'].includes(item.label)
                                                                    );

                                                                    const sections = [];

                                                                    // Basic items (Calories, Protein)
                                                                    basicItems.forEach(item => {
                                                                        let displayValue = item.value;

                                                                        // Add calorie percentage for protein
                                                                        if (item.label === 'Protein') {
                                                                            const proteinGrams = parseFloat(item.value.replace(/[^\d.]/g, ''));
                                                                            const fatItem = allItems.find(i => i.label === 'Total Fat');
                                                                            const carbsItem = allItems.find(i => i.label === 'Total Carbs');

                                                                            if (fatItem && carbsItem) {
                                                                                const fatGrams = parseFloat(fatItem.value.replace(/[^\d.]/g, ''));
                                                                                const carbGrams = parseFloat(carbsItem.value.replace(/[^\d.]/g, ''));

                                                                                const proteinCalories = proteinGrams * 4;
                                                                                const fatCalories = fatGrams * 9;
                                                                                const carbCalories = carbGrams * 4;
                                                                                const totalCalculatedCalories = proteinCalories + fatCalories + carbCalories;

                                                                                const percentage = totalCalculatedCalories > 0 ? Math.round((proteinCalories / totalCalculatedCalories) * 100) : 0;
                                                                                displayValue = `${item.value} (${percentage}%)`;
                                                                            }
                                                                        }

                                                                        sections.push(
                                                                            <tr key={`basic-${item.label}`} className={rowIndex % 2 === 0 ? "bg-white" : "bg-gray-50"}>
                                                                                <td className="px-3 py-2 font-medium text-gray-700 border-r border-gray-200 w-1/2">
                                                                                    {item.label}
                                                                                </td>
                                                                                <td className="px-3 py-2 text-gray-600">
                                                                                    {displayValue}
                                                                                </td>
                                                                            </tr>
                                                                        );
                                                                        rowIndex++;
                                                                    });

                                                                    // Fat section
                                                                    if (fatItems.length > 0) {
                                                                        const totalFat = fatItems.find(item => item.label === 'Total Fat');
                                                                        const subFats = fatItems.filter(item => item.label !== 'Total Fat');

                                                                        // Total Fat header
                                                                        if (totalFat) {
                                                                            let displayValue = totalFat.value;

                                                                            // Add calorie percentage for total fat
                                                                            const proteinItem = allItems.find(i => i.label === 'Protein');
                                                                            const carbsItem = allItems.find(i => i.label === 'Total Carbs');

                                                                            if (proteinItem && carbsItem) {
                                                                                const proteinGrams = parseFloat(proteinItem.value.replace(/[^\d.]/g, ''));
                                                                                const carbGrams = parseFloat(carbsItem.value.replace(/[^\d.]/g, ''));
                                                                                const fatGrams = parseFloat(totalFat.value.replace(/[^\d.]/g, ''));

                                                                                const proteinCalories = proteinGrams * 4;
                                                                                const fatCalories = fatGrams * 9;
                                                                                const carbCalories = carbGrams * 4;
                                                                                const totalCalculatedCalories = proteinCalories + fatCalories + carbCalories;

                                                                                const percentage = totalCalculatedCalories > 0 ? Math.round((fatCalories / totalCalculatedCalories) * 100) : 0;
                                                                                displayValue = `${totalFat.value} (${percentage}%)`;
                                                                            }

                                                                            sections.push(
                                                                                <tr key="total-fat" className={rowIndex % 2 === 0 ? "bg-white" : "bg-gray-50"}>
                                                                                    <td className="px-3 py-2 font-medium text-gray-700 border-r border-gray-200 w-1/2">
                                                                                        {totalFat.label}
                                                                                    </td>
                                                                                    <td className="px-3 py-2 text-gray-600">
                                                                                        {displayValue}
                                                                                    </td>
                                                                                </tr>
                                                                            );
                                                                            rowIndex++;
                                                                        }

                                                                        // Sub fat types
                                                                        subFats.forEach(item => {
                                                                            sections.push(
                                                                                <tr key={`fat-${item.label}`} className={rowIndex % 2 === 0 ? "bg-white" : "bg-gray-50"}>
                                                                                    <td className="px-3 py-2 text-gray-600 border-r border-gray-200 w-1/2 pl-6">
                                                                                        {item.label}
                                                                                    </td>
                                                                                    <td className="px-3 py-2 text-gray-600">
                                                                                        {item.value}
                                                                                    </td>
                                                                                </tr>
                                                                            );
                                                                            rowIndex++;
                                                                        });
                                                                    }

                                                                    // Carbs section
                                                                    if (carbItems.length > 0) {
                                                                        const totalCarbs = carbItems.find(item => item.label === 'Total Carbs');
                                                                        const subCarbs = carbItems.filter(item => item.label !== 'Total Carbs');

                                                                        // Total Carbs header
                                                                        if (totalCarbs) {
                                                                            let displayValue = totalCarbs.value;

                                                                            // Add calorie percentage for total carbs
                                                                            const proteinItem = allItems.find(i => i.label === 'Protein');
                                                                            const fatItem = allItems.find(i => i.label === 'Total Fat');

                                                                            if (proteinItem && fatItem) {
                                                                                const proteinGrams = parseFloat(proteinItem.value.replace(/[^\d.]/g, ''));
                                                                                const fatGrams = parseFloat(fatItem.value.replace(/[^\d.]/g, ''));
                                                                                const carbGrams = parseFloat(totalCarbs.value.replace(/[^\d.]/g, ''));

                                                                                const proteinCalories = proteinGrams * 4;
                                                                                const fatCalories = fatGrams * 9;
                                                                                const carbCalories = carbGrams * 4;
                                                                                const totalCalculatedCalories = proteinCalories + fatCalories + carbCalories;

                                                                                const percentage = totalCalculatedCalories > 0 ? Math.round((carbCalories / totalCalculatedCalories) * 100) : 0;
                                                                                displayValue = `${totalCarbs.value} (${percentage}%)`;
                                                                            }

                                                                            sections.push(
                                                                                <tr key="total-carbs" className={rowIndex % 2 === 0 ? "bg-white" : "bg-gray-50"}>
                                                                                    <td className="px-3 py-2 font-medium text-gray-700 border-r border-gray-200 w-1/2">
                                                                                        {totalCarbs.label}
                                                                                    </td>
                                                                                    <td className="px-3 py-2 text-gray-600">
                                                                                        {displayValue}
                                                                                    </td>
                                                                                </tr>
                                                                            );
                                                                            rowIndex++;
                                                                        }

                                                                        // Sub carb types
                                                                        subCarbs.forEach(item => {
                                                                            sections.push(
                                                                                <tr key={`carb-${item.label}`} className={rowIndex % 2 === 0 ? "bg-white" : "bg-gray-50"}>
                                                                                    <td className="px-3 py-2 text-gray-600 border-r border-gray-200 w-1/2 pl-6">
                                                                                        {item.label}
                                                                                    </td>
                                                                                    <td className="px-3 py-2 text-gray-600">
                                                                                        {item.value}
                                                                                    </td>
                                                                                </tr>
                                                                            );
                                                                            rowIndex++;
                                                                        });
                                                                    }

                                                                    // Vitamins & Minerals section
                                                                    if (vitaminMineralItems.length > 0) {
                                                                        // Section header
                                                                        sections.push(
                                                                            <tr key="vitamins-minerals-header" className={rowIndex % 2 === 0 ? "bg-white" : "bg-gray-50"}>
                                                                                <td className="px-3 py-2 font-medium text-gray-700 border-r border-gray-200 w-1/2">
                                                                                    Vitamins & Minerals
                                                                                </td>
                                                                                <td className="px-3 py-2 text-gray-600">

                                                                                </td>
                                                                            </tr>
                                                                        );
                                                                        rowIndex++;

                                                                        // Individual vitamins and minerals
                                                                        vitaminMineralItems.forEach(item => {
                                                                            sections.push(
                                                                                <tr key={`vitamin-${item.label}`} className={rowIndex % 2 === 0 ? "bg-white" : "bg-gray-50"}>
                                                                                    <td className="px-3 py-2 text-gray-600 border-r border-gray-200 w-1/2 pl-6">
                                                                                        {item.label}
                                                                                    </td>
                                                                                    <td className="px-3 py-2 text-gray-600">
                                                                                        {item.value} ({item.daily_value})
                                                                                    </td>
                                                                                </tr>
                                                                            );
                                                                            rowIndex++;
                                                                        });
                                                                    }

                                                                    return sections;
                                                                })()}
                                                            </tbody>
                                                        </table>
                                                    </div>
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
                                        {isSnapshotExpanded ? 'Show Less' : 'Full Nutritional Profile'}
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