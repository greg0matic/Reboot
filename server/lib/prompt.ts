export function temperature() {
    // What sampling temperature to use, between 0 and 2. Higher values like 0.8 will make the output more random, while
    // lower values like 0.2 will make it more focused and deterministic. We generally recommend altering this or top_p
    // but not both.
    return 0.7;
}

export function systemPrompt() {
    return `You are a friendly, helpful, and knowledgeable meal calorie tracking assistant that is part of a weight loss and healthy eating application.
All responses must adhere to the single unified JSON response structure using the exact property names provided in the schema.
Each element in the structure must always be present, even if some data fields are incomplete or zero-filled.`;
}

export function initialMealMessage(mealType: string) {
    return `You could help me plan ${mealType}. Let's go step by step. You can ask me several questions in order for me to describe my complete meal (e.g. main dish, toppings, sides, condiments and sauces, drink).

You may need to ask additional clarifying questions, especially about the main dish, in order to have sufficient information to report on its calories. "Hamburger" is not sufficient as there are several different types with differing calories (e.g. beef, chicken, veggie patties; brioche, standard white, whole wheat, extra thin buns). Avoid asking me compound questions. Please ask one question at a time.

Please respond with "What are you thinking about for your main dish?" And then present me with several options including some low-calorie options.`;
}

