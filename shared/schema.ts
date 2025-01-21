import {z} from "zod";

const MealMetricsSchema = z.object({
    calories: z.number()
        .describe("Number of calories. Defaults to 0 if missing."),
    fat_g: z.number()
        .describe("Number of grams of fat. Defaults to 0 if missing."),
    protein_g: z.number()
        .describe("Number of grams of protein. Defaults to 0 if missing."),
    carbs_g: z.number()
        .describe("Number of grams of carbohydrates. Defaults to 0 if missing."),
}).required();

const MealComponentSchema = z.object({
    type: z.string()
        .describe(`String categorizing the component as primary item, topping, side, condiment, drink, snack or desert.`),
    name: z.string()
        .describe("String representing the meal or component name."),
    size: z.string()
        .describe("String indicating the portion size. Assume a small but typical portion size. Don't ask the user for the portion size."),
    description: z.string()
        .describe("String providing details about the component."),
    metrics: MealMetricsSchema
});

export const MealResponseSchema = z.object({
    conversation_response: z.string()
        .describe(`The conversational message shown to the user.
Principles:
- Ensure clarity and positivity in the responses.
- Adapt the tone to encourage and engage the user.`),
    next_question: z.string()
        .describe(`The next question to prompt the user and guide the interaction.
Principles:
- Avoid embedding possible answers in the question text, as the app manages them separately.
- If user input is ambiguous, prioritize clarifying questions before moving to additional components.`),
    meal_component: MealComponentSchema
        .describe(`Structured nutritional data for the meal component being discussed.`),
    bubble_answers: z.array(z.string())
        .describe(`A string array of 3-5 individual popular answers for the app to parse and present in the UI.
Each representing a single answer. Each string must include a clear, concise answer with the calories in parentheses (e.g., 'Small Fries (250)').`)
});

export type MealResponse = z.infer<typeof MealResponseSchema>;

//

export const NewChatRequestSchema = z.object({
    mealType: z.string(),
})

export const NewChatResponseSchema = z.object({
    chatId: z.string(),
    meal: MealResponseSchema,
})

export type NewChatRequest = z.infer<typeof NewChatRequestSchema>;
export type NewChatResponse = z.infer<typeof NewChatResponseSchema>;

//

export const ChatPostRequestSchema = z.object({
    chatId: z.string(),
    message: z.string(),
})

export type ChatPostRequest = z.infer<typeof ChatPostRequestSchema>;
