import OpenAI from "openai";
import {zodResponseFormat} from "openai/helpers/zod";
import {ChatCompletionMessageParam} from "openai/src/resources/chat/completions";
import {MealComponent, MealComponentSchema, MealResponse, MealResponseSchema, SnapshotResponse, SnapshotResponseSchema, BadgeExplanationResponse, BadgeExplanationResponseSchema, NutritionalProfileResponse, NutritionalProfileResponseSchema, MealNotesResponse, MealNotesResponseSchema} from "../../shared/schema";
import {inspect} from "util"
import {mealSuggestionSystemPrompt, systemPrompt, snapshotSystemPrompt, nutritionalProfileSystemPrompt, badgeExplanationSystemPrompt, mealNotesSystemPrompt, temperature} from "./prompt";

export const MODEL_VERSION = "gpt-4.1";  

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

export async function chatSnapshot(foodItem: string): Promise<SnapshotResponse> {
    const systemPromptContent = snapshotSystemPrompt();
    console.log('=== SNAPSHOT SYSTEM PROMPT ===');
    console.log(systemPromptContent);
    console.log('=== END SYSTEM PROMPT ===');
    
    const messages = [{
        role: 'system',
        content: systemPromptContent
    }, {
        role: 'user',
        content: `Analyze this food item: ${foodItem}`
    }];

    const start = process.hrtime.bigint();
    const completion = await openai.chat.completions.create({
        model: MODEL_VERSION,
        messages: messages,
        response_format: zodResponseFormat(SnapshotResponseSchema, "food_snapshot"),
        temperature: temperature(),
    });
    const elapsed = Number(process.hrtime.bigint() - start) / 1000000;

    const parsedContent = JSON.parse(completion.choices[0].message.content);

    // Debug log
    console.log(`snapshot completions.create [${elapsed}ms]`)
    console.log("Food item:", foodItem);
    console.log("Response:", parsedContent);
    return SnapshotResponseSchema.parse(parsedContent);
}

export async function explainBadge(foodItem: string, badge: string): Promise<BadgeExplanationResponse> {
    const systemPromptContent = badgeExplanationSystemPrompt();
    console.log('=== BADGE EXPLANATION SYSTEM PROMPT ===');
    console.log(systemPromptContent);
    console.log('=== END SYSTEM PROMPT ===');
    
    const messages = [{
        role: 'system',
        content: systemPromptContent
    }, {
        role: 'user',
        content: `Why is ${foodItem} ${badge}?`
    }];

    const start = process.hrtime.bigint();
    const completion = await openai.chat.completions.create({
        model: MODEL_VERSION,
        messages: messages,
        response_format: zodResponseFormat(BadgeExplanationResponseSchema, "badge_explanation"),
        temperature: temperature(),
    });
    const elapsed = Number(process.hrtime.bigint() - start) / 1000000;

    const parsedContent = JSON.parse(completion.choices[0].message.content);

    // Debug log
    console.log(`badge explanation completions.create [${elapsed}ms]`)
    console.log("Food item:", foodItem, "Badge:", badge);
    console.log("Response:", parsedContent);
    
    return BadgeExplanationResponseSchema.parse(parsedContent);
}

export async function chatNutritionalProfile(foodItem: string): Promise<NutritionalProfileResponse> {
    const systemPromptContent = nutritionalProfileSystemPrompt();
    console.log('=== NUTRITIONAL PROFILE SYSTEM PROMPT ===');
    console.log(systemPromptContent);
    console.log('=== END SYSTEM PROMPT ===');
    
    const messages = [{
        role: 'system',
        content: systemPromptContent
    }, {
        role: 'user',
        content: `Provide detailed nutritional information for: ${foodItem}`
    }];

    const start = process.hrtime.bigint();
    const completion = await openai.chat.completions.create({
        model: MODEL_VERSION,
        messages: messages,
        response_format: zodResponseFormat(NutritionalProfileResponseSchema, "nutritional_profile"),
        temperature: temperature(),
    });
    const elapsed = Number(process.hrtime.bigint() - start) / 1000000;

    const parsedContent = JSON.parse(completion.choices[0].message.content);

    // Debug log
    console.log(`nutritional profile completions.create [${elapsed}ms]`)
    console.log("Food item:", foodItem);
    console.log("Response:", parsedContent);
    return NutritionalProfileResponseSchema.parse(parsedContent);
}

export async function chatMealNotes(mealComponents: MealComponent[], aggregatedMetrics: any): Promise<MealNotesResponse> {
    const systemPromptContent = mealNotesSystemPrompt();
    console.log('=== MEAL NOTES SYSTEM PROMPT ===');
    console.log(systemPromptContent);
    console.log('=== END SYSTEM PROMPT ===');
    
    // Create a structured meal summary for the AI
    const mealSummary = {
        components: mealComponents.map(component => ({
            name: component.user_response.component_metrics.name,
            type: component.user_response.component_metrics.component_type,
            portion: component.user_response.component_metrics.portion_size,
            description: component.user_response.component_metrics.description,
            nutritional_metrics: component.user_response.component_metrics.nutritional_metrics,
            badges: component.user_response.component_metrics.badges || []
        })),
        total_metrics: aggregatedMetrics
    };
    
    const messages = [{
        role: 'system',
        content: systemPromptContent
    }, {
        role: 'user',
        content: `Generate meal notes for this meal: ${JSON.stringify(mealSummary, null, 2)}`
    }];

    const start = process.hrtime.bigint();
    const completion = await openai.chat.completions.create({
        model: MODEL_VERSION,
        messages: messages,
        response_format: zodResponseFormat(MealNotesResponseSchema, "meal_notes"),
        temperature: temperature(),
    });
    const elapsed = Number(process.hrtime.bigint() - start) / 1000000;

    const parsedContent = JSON.parse(completion.choices[0].message.content);

    // Debug log
    console.log(`meal notes completions.create [${elapsed}ms]`)
    console.log("Meal components:", mealComponents.length);
    console.log("Response:", parsedContent);
    return MealNotesResponseSchema.parse(parsedContent);
}