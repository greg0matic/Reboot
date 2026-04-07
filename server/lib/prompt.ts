import {readFileSync} from "fs";
import {fileURLToPath} from "url";
import {dirname, resolve} from "path";
import ejs from 'ejs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

export function temperature() {
    // What sampling temperature to use, between 0 and 2. Higher values like 0.8 will make the output more random, while
    // lower values like 0.2 will make it more focused and deterministic. We generally recommend altering this or top_p
    // but not both.
    return 0.5;
}

export function systemPrompt() {
    const filepath = resolve(__dirname, "system.prompt.txt");
    return readFileSync(filepath, 'utf8');
}

export function initialMealMessage(mealType: string) {
    return `You could help me plan ${mealType}. Respond with: What are you thinking about for ${mealType}? And present me with several options including some low-calorie options.`;
}

export function mealSuggestionSystemPrompt(mealType: string, memory: string) {
    const filepath = resolve(__dirname, "meal_suggestion_system.prompt.txt");
    const template = readFileSync(filepath, 'utf8');
    return ejs.render(template, {
        mealType: mealType,
        memory: memory,
    });
}

export function snapshotSystemPrompt() {
    const filepath = resolve(__dirname, "snapshot.prompt.txt");
    return readFileSync(filepath, 'utf8');
}

export function nutritionalProfileSystemPrompt() {
    const filepath = resolve(__dirname, "nutritional_profile.prompt.txt");
    return readFileSync(filepath, 'utf8');
}

export function badgeExplanationSystemPrompt() {
    const filepath = resolve(__dirname, "badge_explanation.prompt.txt");
    return readFileSync(filepath, 'utf8');
}

export function mealNotesSystemPrompt() {
    const filepath = resolve(__dirname, "meal_notes.prompt.txt");
    return readFileSync(filepath, 'utf8');
}
