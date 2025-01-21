
export function initialMealMessage(mealType: string) {
    return `You could help me plan ${mealType}. Let's go step by step. You can ask me several questions in order for me to describe my complete meal (e.g. main dish, toppings, sides, condiments and sauces, drink).

You may need to ask additional clarifying questions, especially about the main dish, in order to have sufficient information to report on its calories. "Hamburger" is not sufficient as there are several different types with differing calories (e.g. beef, chicken, veggie patties; brioche, standard white, whole wheat, extra thin buns). Avoid asking me compound questions. Please ask one question at a time.

Please respond with "What are you thinking about for your main dish?" And then present me with several options including some low-calorie options.`;
};
