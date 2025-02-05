import OpenAI from "openai";
import {zodResponseFormat} from "openai/helpers/zod";
import {ChatCompletionMessageParam} from "openai/src/resources/chat/completions";
import {MealComponent, MealComponentSchema} from "../../shared/schema";
import {inspect} from "util"
import {systemPrompt, temperature} from "./prompt";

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
    const elapsed = (process.hrtime.bigint() - start) / 1000000n;

    const parsedContent = JSON.parse(completion.choices[0].message.content);

    // Debug log
    console.log(`completions.create [${elapsed}ms]`)
    for (const message of fullMessages) {
        console.log(`  ${message.role}: ${message.content.slice(0, 50)}${message.content.length < 50 ? '' : '...'}`)
    }
    console.log(inspect(parsedContent, {depth: null, colors: true}));

    return MealComponentSchema.parse(parsedContent);
}
