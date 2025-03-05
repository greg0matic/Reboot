import React, {createContext, useContext, useState} from 'react';
import {MealChatMessage, MealType, NewChatRequest, NewChatResponse} from "../../../shared/schema";
import {v4 as uuidv4} from "uuid";

const ChatContext = createContext({});

export type ChatProviderResponse = {
    promise: Promise<NewChatResponse>,
    chatResponse: NewChatResponse,
}

export const ChatProvider = ({children}) => {
    const [chatState, setChatState] = useState({});

    return (
        <ChatContext.Provider value={{chatState, setChatState}}>
            {children}
        </ChatContext.Provider>
    );
};

export const useChatCache = () => {
    const {chatState, setChatState} = useContext(ChatContext);

    // Create a new chat id, asynchronously ping the backend and cache the start of the chat
    const createChat = (authFetch: any, mealType: MealType, preset: string) => {
        const chatId = uuidv4();
        const req: NewChatRequest = {
            chatId: chatId,
            mealType: mealType,
            preset: preset
        };
        const promise = authFetch('/api/chat/new', {  // not awaited
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify(req),
        }).then((resp)   => {
            return resp.json();
        });
        setChatState((prev) => {
            let messages : Array<MealChatMessage> = [];
            if (preset) {
                messages = [{'role': 'user', 'content': preset, messageIndex: 0, mealComponent: null}];
            }
            return {
                ...prev,
                [chatId]: {
                    promise: promise,
                    chatResponse: {
                        messages: messages
                    }
                }
            };
        });
        return chatId;
    }

    const getChat = (authFetch: any, chatId: string): ChatProviderResponse => {
        const cacheChat = chatState[chatId];
        if (cacheChat) {
            delete chatState[chatId];
            return cacheChat;
        }
        const promise = authFetch(`/api/chat/${chatId}`, {
            method: 'GET',
        }).then((resp)   => {
            return resp.json();
        });
        return {
            promise: promise,
            chatResponse: null,
        };
    }

    return [createChat, getChat];
};

