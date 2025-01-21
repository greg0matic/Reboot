export function initialMealMessage(mealType: string) {
    return `You are an assistant that always outputs responses as JSON objects.
I'd like to discuss ${mealType} with you. Can you provide me with a list of healthy, low calorie options 
using bubble_answers please? When I've selected my main meal item, ask me about that item if it has sub
components if appropriate (e.g. a hamburger has a patty and bun, and a pizza has a crust type), then ask about 
toppings, sides and drinks. Thanks for your help.`;
}
