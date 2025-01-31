import OpenAI from "openai";
import {zodResponseFormat} from "openai/helpers/zod";
import {ChatCompletionMessageParam} from "openai/src/resources/chat/completions";
import {MealComponent, MealComponentSchema} from "../../shared/schema";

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
import {systemPrompt, temperature} from "./prompt";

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
    const formatJsonOutput = (obj: any) => {
        try {
            if (typeof obj === 'string') {
                return JSON.stringify(JSON.parse(obj), null, 2);
            }
            return JSON.stringify(obj, null, 2);
        } catch {
            return obj;
        }
    };

    const logEntry = `[${enrichedLog.timestamp}] ${enrichedLog.model}\nRequest: ${formatJsonOutput(enrichedLog.requestData)}\nResponse: ${formatJsonOutput(enrichedLog.responseData)}${enrichedLog.error ? '\nError: ' + enrichedLog.error : ''}\n----------------------------------------\n\n`;
    writeFileSync('attached_assets/openai-logs.txt', logEntry, { flag: 'a' });

    console.log(`[${enrichedLog.timestamp}] ${enrichedLog.model}`);
    console.log('Request:');
    console.log(formatJsonOutput(enrichedLog.requestData));
    console.log('Response:');
    const responseContent = enrichedLog.responseData?.choices?.[0]?.message?.content;
    console.log(formatJsonOutput(responseContent));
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

export async function chatMeal({messages}: { messages: Array<ChatCompletionMessageParam> }): Promise<MealComponent> {
    // Log the chat request
    const timestamp = new Date().toISOString();

    const developerMessage: ChatCompletionMessageParam = {
        role: 'system',
        content: systemPrompt()
    };

    const fullMessages = [developerMessage, ...messages];

    try {
        const completion = await openai.chat.completions.create({
            model: MODEL_VERSION,
            messages: fullMessages,
            response_format: zodResponseFormat(MealComponentSchema, "meal_component"),
            temperature: temperature(),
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

        return MealComponentSchema.parse(JSON.parse(completion.choices[0].message.content));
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