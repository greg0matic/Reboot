import OpenAI from "openai";
import {zodResponseFormat} from "openai/helpers/zod";
import {ChatCompletionMessageParam} from "openai/src/resources/chat/completions";
import {MealResponse, MealResponseSchema} from "../../shared/schema";

// For conversation capabilities, use gpt-4-turbo-preview as it's optimized for chat
export const MODEL_VERSION = "gpt-4o-2024-08-06";
export const TIMEOUT = 30000; // 30 seconds

interface APILog {
    timestamp: string;
    requestData: any;
    responseData: any;
    model: string;
    sessionId?: string;
    error?: string;
    contextState: {
        instructionVersion: string;
        messageCount: number;
        isSystemMessage: boolean;
    };
}

let apiLogs: APILog[] = [];

import { writeFileSync } from 'fs';

// Clear logs on initialization
clearLogs();
// Clear log file
writeFileSync('attached_assets/openai-logs.txt', '');

function addApiLog(log: APILog) {
    // Add context tracking
    const enrichedLog = {
        ...log,
        contextState: {
            instructionVersion: log.requestData?.messages?.[0]?.request_content?.match(/version:\s*(\d+)/)?.[1] || 'unknown',
            messageCount: log.requestData?.messages?.length || 0,
            isSystemMessage: log.requestData?.messages?.[0]?.role === 'system'
        }
    };

    apiLogs.push(enrichedLog);
    if (apiLogs.length > 1000) {
        apiLogs = apiLogs.slice(-1000);
    }

    // Log to console and file
    const logEntry = `[${enrichedLog.timestamp}] ${enrichedLog.model}\nRequest: ${JSON.stringify(enrichedLog.requestData, null, 2)}\nResponse: ${JSON.stringify(enrichedLog.responseData, null, 2)}${enrichedLog.error ? '\nError: ' + enrichedLog.error : ''}\n----------------------------------------\n\n`;
    writeFileSync('attached_assets/openai-logs.txt', logEntry, { flag: 'a' });
    
    console.log(`[${enrichedLog.timestamp}] ${enrichedLog.model}\nRequest:`, enrichedLog.requestData, '\nResponse:', enrichedLog.responseData);
    if (enrichedLog.error) {
        console.error('Error:', enrichedLog.error);
    }
}

export function exportLogsAsText(): string {
    const logContent = apiLogs.length === 0 ? 'No logs available' :
        apiLogs.map(log => {
            return `[${log.timestamp}] ${log.model}\nRequest: ${JSON.stringify(log.requestData, null, 2)}\nResponse: ${JSON.stringify(log.responseData, null, 2)}${log.error ? '\nError: ' + log.error : ''}\n----------------------------------------\n\n`;
        }).join('\n');
    
    // Write to file
    fs.writeFileSync('attached_assets/openai-logs.txt', logContent);
    return logContent;
}

export function clearLogs() {
    // Clear memory logs
    apiLogs = [];
}

const openai = new OpenAI();

export async function chatMeal({messages}: { messages: Array<ChatCompletionMessageParam> }): Promise<MealResponse> {
    // Log the chat request
    const timestamp = new Date().toISOString();
    
    const developerMessage: ChatCompletionMessageParam = {
        role: 'system',
        content: `You are a friendly, helpful, and knowledgeable meal calorie tracking assistant that is part of a weight loss and healthy eating application.
All responses must adhere to the single unified JSON response structure using the exact property names provided in the schema.
Each element in the structure must always be present, even if some data fields are incomplete or zero-filled.
`
    };

    const fullMessages = [developerMessage, ...messages];
    
    try {
        const completion = await openai.beta.chat.completions.parse({
            model: MODEL_VERSION,
            messages: fullMessages,
            response_format: zodResponseFormat(MealResponseSchema, "meal_response"),
        });

        // Log successful API call
        addApiLog({
            timestamp,
            requestData: {
                model: MODEL_VERSION,
                messages: fullMessages
            },
            responseData: completion,
            model: MODEL_VERSION
        });

        return completion.choices[0].message.parsed as MealResponse;
    } catch (error) {
        // Log failed API call
        addApiLog({
            timestamp,
            requestData: {
                model: MODEL_VERSION,
                messages: fullMessages
            },
            responseData: null,
            model: MODEL_VERSION,
            error: error instanceof Error ? error.message : 'Unknown error'
        });
        throw error;
    }
}
