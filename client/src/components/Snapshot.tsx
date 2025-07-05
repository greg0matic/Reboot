import React, {useState} from 'react';
import {cn} from '@/lib/utils';
import {BadgeExplanationRequest, BadgeExplanationResponse, SnapshotResponse} from "../../../shared/schema";
import {LoadingAnimation} from './ui/LoadingAnimation';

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

interface SnapshotProps {
    snapshot: SnapshotResponse;
    chatId: string;
    mealName: string;
    authFetch?: any;
}

export function Snapshot({snapshot, chatId, mealName, authFetch}: SnapshotProps) {
    const [badgeExplanation, setBadgeExplanation] = useState<string | null>(null);
    const [clickedBadge, setClickedBadge] = useState<string | null>(null);
    const [isLoadingBadgeExplanation, setIsLoadingBadgeExplanation] = useState(false);
    


    const snapshotData = snapshot;


    const handleBadgeClick = async (badge: string) => {
        if (isLoadingBadgeExplanation) return;

        setIsLoadingBadgeExplanation(true);
        setBadgeExplanation(null);
        setClickedBadge(badge);

        try {
            const req: BadgeExplanationRequest = {
                chatId: chatId,
                foodItem: mealName,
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
        <>
            {isLoadingBadgeExplanation && (
                <LoadingAnimation
                    phases={['Researching', 'Thinking', 'Writing']}
                    totalDuration={5000}
                    textColor="text-gray-500"
                    className="text-xs mb-2 italic"
                />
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
                        dangerouslySetInnerHTML={{__html: renderMarkdown(badgeExplanation)}}
                    />
                </div>
            )}

            {snapshotData.notes_table.length > 0 && (
                <div className="mt-2">
                    <div className="bg-white rounded-lg overflow-hidden border border-gray-200">
                        <table className="w-full text-xs">
                            <tbody>
                            {snapshotData.notes_table.map((item, index) => (
                                <tr key={index} className={index % 2 === 0 ? "bg-white" : "bg-gray-50"}>
                                    <td className="px-3 py-2 font-medium text-gray-700 border-r border-gray-200 w-1/3">
                                        {item.category}
                                    </td>
                                    <td className="px-3 py-2 text-gray-600 relative">
                                        <div className={item.is_positive ? "pr-8" : ""}>
                                            {item.notes}
                                        </div>
                                        {item.is_positive && (
                                            <img
                                                src="/check_positive.png"
                                                alt="Positive"
                                                className="absolute top-2 right-2 w-6 h-6"
                                            />
                                        )}
                                    </td>
                                </tr>
                            ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            

            


            {/* Nutrient Efficiency Cards */}
            {snapshotData?.nutrient_efficiency && (
                <div className="grid grid-cols-2 gap-2 mt-2">
                    <div className="bg-white rounded-lg p-3 border border-gray-200">
                        <div className="text-xs font-medium text-gray-700 mb-2">Calorie Density</div>
                        <div
                            className="font-bold text-2xl text-gray-900">{snapshotData.nutrient_efficiency.calorie_density.number}</div>
                        <div
                            className="text-xs text-gray-600 mt-1">{snapshotData.nutrient_efficiency.calorie_density.relative_rating}</div>
                    </div>
                    <div className="bg-white rounded-lg p-3 border border-gray-200">
                        <div className="text-xs font-medium text-gray-700 mb-2">Protein Efficiency</div>
                        <div
                            className="font-bold text-2xl text-gray-900">{snapshotData.nutrient_efficiency.protein_efficiency.number}</div>
                        <div
                            className="text-xs text-gray-600 mt-1">{snapshotData.nutrient_efficiency.protein_efficiency.relative_rating}</div>
                    </div>
                </div>
            )}

            

            

        </>
    )
}