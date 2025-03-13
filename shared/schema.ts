import {z} from "zod";
import {mealTypeEnum} from "../db/schema";

export enum MealType {
    BREAKFAST = "breakfast",
    LUNCH = "lunch",
    DINNER = "dinner",
    SNACKDESSERT = "snackdessert",
}

export const MealTypeSchema = z.nativeEnum(MealType);

const MealMetricsNumericalSchema = z.object({
    calories: z.number()
        .describe("Number of calories. Defaults to 0 if missing."),
    fat_g: z.number()
        .describe("Number of grams of fat. Defaults to 0 if missing."),
    protein_g: z.number()
        .describe("Number of grams of protein. Defaults to 0 if missing."),
    carbs_g: z.number()
        .describe("Number of grams of carbohydrates. Defaults to 0 if missing."),
});
export type MealMetricsNumerical = z.infer<typeof MealMetricsNumericalSchema>;

const MealMetricsSchema = z.object({
    component_type: z.string()
        .describe("component type: base items, toppings, condiments, sides, drinks and desserts. Default value is '0'"),
    name: z.string()
        .describe("component name. Default value is empty"),
    portion_size: z.string()
        .describe("Typical portion size. Default value is '0'."),
    measured_size: z.string()
        .describe("Volume and weight. Default value is '0'."),
    description: z.string()
        .describe("String providing details about the component. Default value is '0'"),
    nutritional_metrics: MealMetricsNumericalSchema
}).required();

const MealClassificationItemSchema = z.object({
    component_name: z.string()
        .describe(`parsed name of the component`),
    classification: z.string()
        .describe(`classify each component as generic or specific`),
    reasoning: z.string()
        .describe(`Provide your reasoning for the component classification.`),
});

const MealClassificationSchema = z.object({
    component_class: z.array(MealClassificationItemSchema)
        .describe(`An array with an element for each component in the message indicating its classification and reasoning for that selection.`),
    message_class: z.string()
        .describe('specific, multiple specific, generic, multiple generic, both.')
});



const MealBubbleAnswerSchema = z.object({
    option: z.string()
        .describe(`Answer text representing a clear and concise option. For example: 'Small Fries'.`),
    calories: z.number()
        .describe(`Calories for this option. For example: 250.`)
});


const MealNextQuestionSchema = z.object({
    next_question: z.string()
        .describe("A question to prompt the user and guide the interaction."),
    bubble_answers: z.array(MealBubbleAnswerSchema)
        .describe('An array of 4-6 objects, each containing an \'option\' string and a \'calories\' number. This data is used for the app to parse and present in the UI.')
});

const MealUserResponseSchema = z.object({
    confirmation_response: z.string()
        .describe("The confirmation message shown to the user."),
    component_metrics: MealMetricsSchema,
    next_question_answers: MealNextQuestionSchema,
});

export const MealComponentSchema = z.object({
    classifications: MealClassificationSchema,
    user_response: MealUserResponseSchema,
});

export type MealComponent = z.infer<typeof MealComponentSchema>;
export type MealBubbleAnswerSchema = z.infer<typeof MealBubbleAnswerSchema>
//

export type MealChatMessage = {
    content: string;
    role: string;
    messageIndex: number;
    mealComponent: MealComponent | null;
}

export const NewChatRequestSchema = z.object({
    // to avoid any routing delay the client is required to generate the chat uuid
    chatId: z.string(),
    mealType: z.string(),
    preset: z.string(),
})

export interface NewChatResponse {
    chatId: string;
    messages: Array<MealChatMessage>;
}
export type NewChatRequest = z.infer<typeof NewChatRequestSchema>;

//

export const ChatPostRequestSchema = z.object({
    chatId: z.string(),
    message: z.string(),
})

export type ChatPostRequest = z.infer<typeof ChatPostRequestSchema>;

export const ChatConsumeRequestSchema = z.object({
    chatId: z.string(),
    mealType: MealTypeSchema,
    date: z.coerce.date(),
    timezone: z.string(),
})

export type ChatConsumeRequest = z.infer<typeof ChatConsumeRequestSchema>;


//

export type NutritionWeekResponse = {
    // First recorded weight in db
    baselineWeight: number,
    // First day's calories (baseline for deficit calculations)
    baselineCalories: number,

    sum: MealMetricsNumerical,
    startTime: string,
    endTime: string,
    dailyCalories: number[],
    dailyMetricsByType?: Record<string, MealMetricsNumerical[]>,
    dailyTotals?: MealMetricsNumerical[],
    dailyWeights: (number | null)[]
}

///


export const WeighRequestSchema = z.object({
    weight_kg: z.number(),
    date: z.coerce.date(),
    timezone: z.string(),
})

export type WeighRequest = z.infer<typeof WeighRequestSchema>;

///

export const MealRequestSchema = z.object({
    mealType: MealTypeSchema,
})

export type MealRequest = z.infer<typeof MealRequestSchema>;

export const MealSuggestionSchema = z.object({
    name: z.string(),
    calories: z.number()
        .describe("Number of calories"),
});

export const MealResponseSchema = z.object({
    meals: z.array(MealSuggestionSchema),
})

export type MealResponse = z.infer<typeof MealResponseSchema>;
