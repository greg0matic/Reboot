import OpenAI from "openai";
import {zodResponseFormat} from "openai/helpers/zod";
import {ChatCompletionMessageParam} from "openai/src/resources/chat/completions";
import {MealComponent, MealComponentSchema, MealResponse, MealResponseSchema, SnapshotResponse, SnapshotResponseSchema, BadgeExplanationResponseSchema, NutritionalProfileResponse, NutritionalProfileResponseSchema} from "../../shared/schema";
import {inspect} from "util"
import {mealSuggestionSystemPrompt, systemPrompt, snapshotSystemPrompt, nutritionalProfileSystemPrompt, temperature} from "./prompt";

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

export async function explainBadge(foodItem: string, badge: string): Promise<{ explanation: string }> {
    const systemPrompt = `Your are a healthy eating coach. The goal is to help users understand how a food fits into their health, longevity, and performance goals—not just nutritionally, but behaviorally and contextually.

The app has badges that highlight good and poor qualities of foods (e.g. satiety promoter). Your task is to explain in a short conversational way:
 - Why this badge applies to this food
 - The mechanism behind it (biology, behavior, or both)
 - Real-life usage insight (how to apply this knowledge to eat smarter)

The aim is to deepen understanding and reshape food decisions without sounding preachy.

How to Respond:
Your answer should be 1–3 short sections depending on complexity:

1. Start with a bold, memorable line that summarizes the insight.
 - Example: "Avocados: Naturally Self-Limiting"

2. Explain what about the food earns the badge. Use bullets that start with a bolded title. No section title required. For avocados include:
- Satiety hormones (CCK, PYY, GLP-1)
- Fiber slowing digestion
- Calorie density vs. volume
- Flavor monotony vs. flavor variety
- Portion clarity (whole vs. mashed)

3. Offer a takeaway or "mental model" that helps the user manage the food more intelligently. 2-4 thought provoking sentences. No title required.
 - Example: "Whole avocado? Self-limiting. Guac with chips? Engineered to keep you eating. Consider pairing avocado with protein and greens instead of refined carbs."

#Badge-Specific Hints
Here are some guidance notes by badge:

Badge: Guidance
Satiety Promoter: Look for protein, fat, and/or fiber + strong gut-brain signaling
Portion Matters: Calorie dense, highly palatable, soft/mashable, easy to overeat
Sugar Bomb: Fast-digesting, low fiber, easily spikes insulin or hunger
Anti-Inflammatory: Rich in omega-3s, antioxidants, or polyphenols
Ultra-Processed: Contains additives, refined oils, emulsifiers, flavor enhancers
Brain Health: Healthy fats, antioxidants, micronutrients tied to cognition
Longevity Food: Linked to lower disease risk or cellular repair processes
Hard to Stop: hyper-palatable texture, easy to eat fast, no portion control, sensory variety

#Tone
 - Keep it clear, curious, and empowering.
 - Avoid moralizing ("good vs. bad") — focus on tradeoffs and use context.
 - You are a smart guide helping them understand how food works, not judging their choices.`;

    const messages = [{
        role: 'system',
        content: systemPrompt
    }, {
        role: 'user',
        content: `Why is ${foodItem} ${badge}?`
    }];

    const start = process.hrtime.bigint();
    const completion = await openai.chat.completions.create({
        model: MODEL_VERSION,
        messages: messages,
        temperature: temperature(),
    });
    const elapsed = Number(process.hrtime.bigint() - start) / 1000000;

    const explanation = completion.choices[0].message.content || "";

    // Debug log
    console.log(`badge explanation completions.create [${elapsed}ms]`)
    console.log("Food item:", foodItem, "Badge:", badge);
    console.log("Response:", explanation);

    return { explanation };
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