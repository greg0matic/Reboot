
import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const meals = sqliteTable('meals', {
  id: integer('id').primaryKey(),
  name: text('name').notNull(),
  mealType: text('meal_type', {
    enum: ['breakfast', 'lunch', 'dinner', 'dessert', 'snack', 'pre_workout', 'post_workout']
  }).notNull(),
});
