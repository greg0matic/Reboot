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
    nutritional_metrics: MealMetricsNumericalSchema,
    badges: z.array(
        z.enum([
            "Nutrient Dense",
            "High Protein",
            "Protein Efficient", 
            "Brain Health",
            "Heart Friendly",
            "Anti-Inflammatory",
            "Longevity Food",
            "Microbiome Booster",
            "Satiety Promoter",
            "Blood Sugar Friendly",
            "Portion Matters",
            "Sugar Bomb",
            "Ultra-Processed",
            "Filler Food",
            "Calorie Dense",
            "Hard to Stop"
        ])
    ).max(5).describe("Up to 5 highlight tags summarizing key attributes.").optional()
}).required();
export type MealMetrics = z.infer<typeof MealMetricsSchema>;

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

// Snapshot API Schema - streamlined to only include what we actually use
export const SnapshotResponseSchema = z.object({
  notes_table: z.array(
    z.object({
      category: z.enum([
        "Macros",
        "Processing", 
        "Glycemic Impact",
        "Calories",
        "HELP Nutrients",
        "Sustainability",
        "Organic Options"
      ]),
      notes: z.string(),
      is_positive: z.boolean().describe("Whether this consideration is particularly positive for health, longevity, or performance."),
      strength_rating: z.enum(['strong_positive', 'positive', 'neutral', 'negative', 'strong_negative']).describe("How strong of a positive or negative effect this has.")
    })
  ).length(7).describe("Table listing 7 fixed notes in order: Macronutrient Role, Processing, Glycemic Impact, Calories, HELP Nutrients, Sustainability, Organic Options.")
});

export type SnapshotResponse = z.infer<typeof SnapshotResponseSchema>;

export const SnapshotRequestSchema = z.object({
  chatId: z.string(),
  foodItem: z.string(),
});

export type SnapshotRequest = z.infer<typeof SnapshotRequestSchema>;

export const BadgeExplanationRequestSchema = z.object({
  chatId: z.string(),
  foodItem: z.string(),
  badge: z.string(),
});

export type BadgeExplanationRequest = z.infer<typeof BadgeExplanationRequestSchema>;

export const BadgeExplanationResponseSchema = z.object({
  title: z.string().describe("Bold, memorable line that summarizes the insight"),
  explanation_points: z.array(
    z.object({
      point_title: z.string().describe("Bolded title for the explanation point"),
      description: z.string().describe("The explanation text for that point")
    })
  ).describe("Array of explanation points about why the food earns the badge"),
  takeaway: z.string().describe("Mental model that helps the user manage the food more intelligently")
});

export type BadgeExplanationResponse = z.infer<typeof BadgeExplanationResponseSchema>;

export const MealNotesResponseSchema = z.object({
  meal_name: z.string().describe("Short, descriptive name that summarizes the meal in 7–12 words"),
  day_rating: z.number().int().min(1).max(5).describe("Rating from 1-5 based on overall balance, quality, quantity, and alignment with healthy eating principles"),
  top_line_metrics: z.object({
    calories: z.number().describe("Total calories from all meal components"),
    fat_g: z.number().describe("Total grams of fat from all meal components"),
    protein_g: z.number().describe("Total grams of protein from all meal components"),
    carbs_g: z.number().describe("Total grams of carbohydrates from all meal components")
  }),
  positives: z.array(z.string()).describe("Array of positive aspects of the meal"),
  negatives: z.array(z.string()).describe("Array of concerning aspects of the meal"),
  insight_summary: z.string().describe("1-2 sentence summary for assistant reflection or discussion"),
  improvement_suggestions: z.array(z.object({
    suggestion: z.string().describe("A short, specific change to the meal"),
    reason: z.string().describe("Why the change would help (e.g., reduce calories, cut sugar, increase fullness)")
  })).describe("Array of 2-3 actionable suggestions that would improve the meal's nutritional profile")
});

export type MealNotesResponse = z.infer<typeof MealNotesResponseSchema>;

export const MealNotesRequestSchema = z.object({
  chatId: z.string(),
});

export type MealNotesRequest = z.infer<typeof MealNotesRequestSchema>;

export const NutritionalProfileRequestSchema = z.object({
  chatId: z.string(),
  foodItem: z.string(),
});

export type NutritionalProfileRequest = z.infer<typeof NutritionalProfileRequestSchema>;

const StandardMacroLabelEnum = z.enum([
  "Calories",
  "Protein", 
  "Total Fat",
  "Saturated Fat",
  "Polyunsaturated Fat",
  "Monounsaturated Fat",
  "Total Carbs",
  "Fiber",
  "Net Carbs",
  "Total Sugars",
  "Added Sugars"
]);

export const NutritionalProfileResponseSchema = z.object({
  nutritional_profile: z.object({
    serving_size: z.object({
      portion_size: z.string().describe("Common serving description such as '1 cup' or '1 avocado'."),
      measured_size: z.string().describe("Measured equivalent such as '240 ml' or '150 g'.")
    }),
    standard_macros: z.array(
      z.object({
        label: StandardMacroLabelEnum,
        value: z.string(),
      })
    ).length(11).describe("Standard macronutrient breakdown with exactly 11 items in order: Calories, Protein, Total Fat, Saturated Fat, Polyunsaturated Fat, Monounsaturated Fat, Total Carbs, Fiber, Net Carbs, Total Sugars, Added Sugars"),
    macronutrient_details: z.array(
      z.object({
        label: z.string(),
        value: z.string(),
        daily_value: z.string()
      })
    ).describe("Material amino acids, vitamins, minerals.")
  }).describe("Contains serving size plus two tables: one with standard macros and one with macro highlights.")
});

export type NutritionalProfileResponse = z.infer<typeof NutritionalProfileResponseSchema>;