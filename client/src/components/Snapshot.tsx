import React, {useState} from 'react';
import {cn} from '@/lib/utils';
import {BadgeExplanationRequest, BadgeExplanationResponse, SnapshotResponse} from "../../../shared/schema";
import {LoadingAnimation} from './ui/LoadingAnimation';



interface SnapshotProps {
    snapshot: SnapshotResponse;
    chatId: string;
    mealName: string;
    authFetch?: any;
}

export function Snapshot({snapshot, chatId, mealName, authFetch}: SnapshotProps) {
    const [badgeExplanation, setBadgeExplanation] = useState<BadgeExplanationResponse | null>(null);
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
            setBadgeExplanation(data);
        } catch (error) {
            console.error('Error fetching badge explanation:', error);
        } finally {
            setIsLoadingBadgeExplanation(false);
        }
    };




    return (
        <>
            {badgeExplanation && (
                <div className={cn(
                    "rounded-lg p-3 mb-2 text-xs text-gray-700",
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

            {snapshotData.notes_table.length > 0 && (
                <div className="mt-2">
                    <div className="bg-white rounded-lg overflow-hidden border border-gray-200">
                        <table className="w-full text-xs">
                            <tbody>
                            {snapshotData.notes_table.map((item, index) => (
                                <tr key={index} className={index % 2 === 0 ? "bg-white" : "bg-[#F3F4F6]"}>
                                    <td className="px-3 py-2 font-medium text-gray-700 border-r border-gray-200 w-1/3">
                                        {item.category}
                                    </td>
                                    <td className="px-3 py-2 text-gray-600 relative">
                                        <div className="pr-8">
                                            {item.notes}
                                        </div>
                                        {item.strength_rating === 'strong_positive' && (
                                            <img
                                                src={`${import.meta.env.BASE_URL}check_positive.png`}
                                                alt="Strong Positive"
                                                className="absolute top-2 right-2 w-6 h-6"
                                            />
                                        )}
                                        {item.strength_rating === 'positive' && (
                                            <img
                                                src={`${import.meta.env.BASE_URL}check_positive.png`}
                                                alt="Positive"
                                                className="absolute top-2 right-2 w-6 h-6 opacity-40"
                                            />
                                        )}
                                        {item.strength_rating === 'negative' && (
                                            <img
                                                src={`${import.meta.env.BASE_URL}check_negative.png`}
                                                alt="Negative"
                                                className="absolute top-2 right-2 w-6 h-6 opacity-40"
                                            />
                                        )}
                                        {item.strength_rating === 'strong_negative' && (
                                            <img
                                                src={`${import.meta.env.BASE_URL}check_negative.png`}
                                                alt="Strong Negative"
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