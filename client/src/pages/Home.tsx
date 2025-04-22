import {ChatInterface} from '@/components/ChatInterface';
import {useParams, useLocation} from "react-router-dom";
import {MealTypeSchema} from "../../../shared/schema";

interface HomeProps {
    authFetch: any;
}

export default function Home({authFetch}: HomeProps) {
    const params = useParams();
    const mealType = MealTypeSchema.parse(params['mealType']);
    const chatId = params['chatId']!;
    const { state } = useLocation();
    
    if (!state?.selectedDate) {
        throw new Error('Selected date is required');
    }

    return (
        <ChatInterface 
            mealType={mealType} 
            authFetch={authFetch} 
            chatId={chatId}
            selectedDate={state.selectedDate}
        />
    );
}
