import React, {useState} from 'react';
import {cn} from '@/lib/utils';
import {BadgeExplanationRequest, BadgeExplanationResponse, NutritionalProfileResponse, SnapshotRequest, SnapshotResponse, MealBubbleAnswerSchema, MealComponent} from "../../../shared/schema";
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
    const [badgeExplanation, setBadgeExplanation] = useState<BadgeExplanationResponse | null>(null);
    const [clickedBadge, setClickedBadge] = useState<string | null>(null);
    const [isLoadingBadgeExplanation, setIsLoadingBadgeExplanation] = useState(false);
    const [nutritionalProfileData, setNutritionalProfileData] = useState<NutritionalProfileResponse | null>(null);
    const [isLoadingNutritionalProfile, setIsLoadingNutritionalProfile] = useState(false);
    const [isSnapshotExpanded, setIsSnapshotExpanded] = useState(false);


    const handleExpandClick = async () => {
        if (snapshotData) {
            // If data exists, just toggle visibility
            setIsSnapshotExpanded(!isSnapshotExpanded);
            return;
        }

        if (isLoadingSnapshot) return;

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
            setIsSnapshotExpanded(true);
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
            setBadgeExplanation(data);
        } catch (error) {
            console.error('Error fetching badge explanation:', error);
        } finally {
            setIsLoadingBadgeExplanation(false);
        }
    };

    const handleNutritionalProfileClick = async () => {
        if (nutritionalProfileData) {
            // If data exists, just toggle visibility
            setNutritionalProfileData(null);
            return;
        }

        if (isLoadingNutritionalProfile) return;

        setIsLoadingNutritionalProfile(true);

        try {
            const req = {
                chatId: chatId,
                foodItem: meal.name,
            };

            const response = await authFetch('/api/nutritional-profile', {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify(req),
            });

            if (!response.ok) {
                throw new Error(`Nutritional profile request failed: ${response.status}`);
            }

            const data = await response.json();
            setNutritionalProfileData(data);
        } catch (error) {
            console.error('Error fetching nutritional profile:', error);
        } finally {
            setIsLoadingNutritionalProfile(false);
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
                                        {meal.portion_size} - {meal.measured_size}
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

                        {/* Full Nutritional Profile Button */}
                        <div className="flex justify-end mt-2">
                            <button
                                onClick={handleNutritionalProfileClick}
                                disabled={isLoadingNutritionalProfile}
                                className="py-0 text-xs text-gray-600 hover:text-gray-800 transition-colors flex items-center gap-1 disabled:opacity-50"
                            >
                                <img
                                    src={`${import.meta.env.BASE_URL}expand.png`}
                                    alt={nutritionalProfileData ? "Collapse" : "Expand"}
                                    className={`w-4 h-auto transition-transform ${nutritionalProfileData ? 'rotate-180' : ''}`}
                                />
                                {isLoadingNutritionalProfile ? 'Thinking...' : (nutritionalProfileData ? 'Show Less' : 'Full Profile')}
                            </button>
                        </div>

                        {/* Nutritional Profile Section */}
                        {nutritionalProfileData && (
                            <div className="mt-2 space-y-3">
                                <div>
                                    <div className="text-xs font-medium text-gray-700 mb-2 flex justify-between items-center">
                                        <span>Full Nutritional Profile:</span>
                                        <span className="text-xs text-gray-500 font-normal">
                                            {nutritionalProfileData.nutritional_profile.serving_size.portion_size} ({nutritionalProfileData.nutritional_profile.serving_size.measured_size})
                                        </span>
                                    </div>
                                    <div className="bg-white rounded-lg overflow-hidden border border-gray-200">
                                        <table className="w-full text-xs">
                                            <tbody>
                                            {(() => {
                                                let rowIndex = 0;
                                                const allItems = [...nutritionalProfileData.nutritional_profile.standard_macros, ...nutritionalProfileData.nutritional_profile.macronutrient_details];

                                                // Group items by category
                                                const basicItems = allItems.filter(item =>
                                                    ['Calories', 'Protein'].includes(item.label)
                                                );

                                                const fatItems = allItems.filter(item =>
                                                    item.label.toLowerCase().includes('fat')
                                                );

                                                const carbItems = allItems.filter(item =>
                                                    ['Total Carbs', 'Fiber', 'Net Carbs', 'Total Sugars', 'Added Sugars'].includes(item.label)
                                                );

                                                const vitaminMineralItems = allItems.filter(item =>
                                                    !['Calories', 'Protein'].includes(item.label) &&
                                                    !item.label.toLowerCase().includes('fat') &&
                                                    !['Total Carbs', 'Fiber', 'Net Carbs', 'Total Sugars', 'Added Sugars'].includes(item.label)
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
                                                        <tr key={`basic-${item.label}`}
                                                            className={rowIndex % 2 === 0 ? "bg-white" : ""} style={rowIndex % 2 === 1 ? {backgroundColor: '#F3F4F6'} : {}}>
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
                                                            <tr key="total-fat"
                                                                className={rowIndex % 2 === 0 ? "bg-white" : ""} style={rowIndex % 2 === 1 ? {backgroundColor: '#F3F4F6'} : {}}>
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
                                                            <tr key={`fat-${item.label}`}
                                                                className={rowIndex % 2 === 0 ? "bg-white" : ""} style={rowIndex % 2 === 1 ? {backgroundColor: '#F3F4F6'} : {}}>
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
                                                            <tr key="total-carbs"
                                                                className={rowIndex % 2 === 0 ? "bg-white" : ""} style={rowIndex % 2 === 1 ? {backgroundColor: '#F3F4F6'} : {}}>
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

                                                // Sub carb types with emphasis on net carbs and total sugars
                                                subCarbs.forEach(item => {
                                                    let displayValue = item.value;
                                                    let isEmphasized = false;

                                                    // Add percentage for Net Carbs and Total Sugars
                                                    if (item.label === 'Net Carbs' || item.label === 'Total Sugars') {
                                                        const proteinItem = allItems.find(i => i.label === 'Protein');
                                                        const fatItem = allItems.find(i => i.label === 'Total Fat');
                                                        const carbsItem = allItems.find(i => i.label === 'Total Carbs');

                                                        if (proteinItem && fatItem && carbsItem) {
                                                            const proteinGrams = parseFloat(proteinItem.value.replace(/[^\d.]/g, ''));
                                                            const fatGrams = parseFloat(fatItem.value.replace(/[^\d.]/g, ''));
                                                            const carbGrams = parseFloat(carbsItem.value.replace(/[^\d.]/g, ''));
                                                            const itemGrams = parseFloat(item.value.replace(/[^\d.]/g, ''));

                                                            const proteinCalories = proteinGrams * 4;
                                                            const fatCalories = fatGrams * 9;
                                                            const carbCalories = carbGrams * 4;
                                                            const totalCalculatedCalories = proteinCalories + fatCalories + carbCalories;

                                                            const itemCalories = itemGrams * 4; // Carbs are 4 calories per gram
                                                            const percentage = totalCalculatedCalories > 0 ? Math.round((itemCalories / totalCalculatedCalories) * 100) : 0;
                                                            displayValue = `${item.value} (${percentage}%)`;
                                                            isEmphasized = true;
                                                        }
                                                    }

                                                    sections.push(
                                                        <tr key={`carb-${item.label}`}
                                                            className={rowIndex % 2 === 0 ? "bg-white" : ""} style={rowIndex % 2 === 1 ? {backgroundColor: '#F3F4F6'} : {}}>
                                                            <td className={`px-3 py-2 border-r border-gray-200 w-1/2 pl-6 ${isEmphasized ? 'font-medium text-gray-700' : 'text-gray-600'}`}>
                                                                {item.label}
                                                            </td>
                                                            <td className={`px-3 py-2 ${isEmphasized ? 'font-medium text-gray-700' : 'text-gray-600'}`}>
                                                                {displayValue}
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
                                                    <tr key="vitamins-minerals-header"
                                                        className={rowIndex % 2 === 0 ? "bg-white" : ""} style={rowIndex % 2 === 1 ? {backgroundColor: '#F3F4F6'} : {}}>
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
                                                        <tr key={`vitamin-${item.label}`}
                                                            className={rowIndex % 2 === 0 ? "bg-white" : ""} style={rowIndex % 2 === 1 ? {backgroundColor: '#F3F4F6'} : {}}>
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
                            </div>
                        )}

                        {/* Meal badges */}
                        {meal.badges && meal.badges.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-2">
                                {meal.badges.map((badge, index) => {
                                    const negativeBadges = ["Portion Matters", "Sugar Bomb", "Ultra-Processed", "Filler Food", "Calorie Dense", "Hard to Stop"];
                                    const isNegativeBadge = negativeBadges.includes(badge);

                                    return (
                                        <button
                                            key={index}
                                            onClick={() => handleBadgeClick(badge)}
                                            disabled={isLoadingBadgeExplanation}
                                            className={cn(
                                                "px-2 py-1 rounded-full text-xs transition-colors disabled:opacity-50",
                                                isNegativeBadge
                                                    ? "bg-red-100 text-red-800 hover:bg-red-200"
                                                    : "bg-blue-100 text-blue-800 hover:bg-blue-200"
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
                                "rounded-lg p-3 mt-3 text-xs text-gray-700",
                                (() => {
                                    const negativeBadges = ["Portion Matters", "Sugar Bomb", "Ultra-Processed", "Filler Food", "Calorie Dense", "Hard to Stop"];
                                    const isNegativeBadge = clickedBadge && negativeBadges.includes(clickedBadge);
                                    return isNegativeBadge
                                        ? "bg-red-50 border border-red-200"
                                        : "bg-blue-50 border border-blue-200";
                                })()
                            )}>
                                <div className="flex justify-between items-start mb-2">
                                    <div className="font-bold text-sm">{badgeExplanation.title}</div>
                                    <button
                                        onClick={() => {
                                            setBadgeExplanation(null);
                                            setClickedBadge(null);
                                        }}
                                        className={cn(
                                            "p-1 rounded transition-colors flex-shrink-0 ml-2",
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
                                            src={`${import.meta.env.BASE_URL}close_icon.png`}
                                            alt="Close"
                                            className="w-4 h-4"
                                        />
                                    </button>
                                </div>
                                <ul className="list-disc ml-4 mt-2 space-y-1">
                                    {badgeExplanation.explanation_points.map((point, index) => (
                                        <li key={index} className="mb-1">
                                            <span className="font-bold">{point.point_title}:</span> {point.description}
                                        </li>
                                    ))}
                                </ul>
                                <div className="mt-3 text-gray-700">{badgeExplanation.takeaway}</div>
                            </div>
                        )}

                        {/* Confirmation response inside meal metrics card */}
                        {message.user_response && (
                            <div className="mt-3 text-gray-900 text-sm">
                                {message.user_response.confirmation_response}
                            </div>
                        )}

                        {/* Show more / Show less button */}
                        <div className="flex justify-end mt-0">
                            <button
                                onClick={handleExpandClick}
                                disabled={isLoadingSnapshot}
                                className="py-0 text-xs text-gray-600 hover:text-gray-800 transition-colors flex items-center gap-1 disabled:opacity-50"
                            >
                                <img
                                    src={`${import.meta.env.BASE_URL}expand.png`}
                                    alt={isSnapshotExpanded ? "Collapse" : "Expand"}
                                    className={`w-4 h-auto transition-transform ${isSnapshotExpanded ? 'rotate-180' : ''}`}
                                />
                                {isLoadingSnapshot ? 'Thinking...' : (isSnapshotExpanded ? 'Less' : 'More')}
                            </button>
                        </div>

                        {isSnapshotExpanded && snapshotData && (
                            <div className="mt-1 bg-transparent rounded-lg p-0 text-xs">
                                <Snapshot snapshot={snapshotData} chatId={chatId} authFetch={authFetch}
                                                           mealName={meal.name}/>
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