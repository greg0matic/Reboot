import OpenAI from "openai";
import {zodResponseFormat} from "openai/helpers/zod";
import {ChatCompletionMessageParam} from "openai/src/resources/chat/completions";
import {MealComponent, MealComponentSchema, MealResponse, MealResponseSchema, MealType} from "../../shared/schema";
import {inspect} from "util"
import {mealSuggestionSystemPrompt, systemPrompt, temperature} from "./prompt";

export const MODEL_VERSION = "gpt-4o";  

const openai = new OpenAI();

export async function chatMeal({messages}: { messages: Array<ChatCompletionMessageParam> }): Promise<MealComponent> {
    const developerMessage: ChatCompletionMessageParam = {
        role: 'system',
        content: systemPrompt()
    };

    const fullMessages = [developerMessage, ...messages];

    const start = process.hrtime.bigint();
    const completion = await openai.chat.completions.create({
        model: MODEL_VERSION,
        messages: fullMessages,
        response_format: zodResponseFormat(MealComponentSchema, "meal_component"),
        temperature: temperature(),
    });
    const elapsed = Number(process.hrtime.bigint() - start) / 1000000;

    const parsedContent = JSON.parse(completion.choices[0].message.content);

    // Debug log
    console.log(`completions.create [${elapsed}ms]`)
    for (const message of fullMessages) {
        console.log(`  ${message.role}: ${message.content.slice(0, 50)}${message.content.length < 50 ? '' : '...'}`)
    }
    console.log("Response:", parsedContent);
    return MealComponentSchema.parse(parsedContent);
}

export async function chatMealSuggestion(mealType: MealType, memory: string): Promise<MealResponse> {
    const messages = [{
        role: 'system',
        content: mealSuggestionSystemPrompt(mealType, memory)
    }];

    const start = process.hrtime.bigint();
    const completion = await openai.chat.completions.create({
        model: MODEL_VERSION,
        messages: messages,
        response_format: zodResponseFormat(MealResponseSchema, "meal_suggestions"),
        temperature: temperature(),
    });
    const elapsed = Number(process.hrtime.bigint() - start) / 1000000;

    const parsedContent = JSON.parse(completion.choices[0].message.content);

    // Debug log
    console.log(`completions.create [${elapsed}ms]`)
    console.log("Response:", parsedContent);
    return MealResponseSchema.parse(parsedContent);
}
