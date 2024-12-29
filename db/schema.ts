
import { integer, sqliteTable, text, datetime } from 'drizzle-orm/sqlite-core';

export const meals = sqliteTable('meals', {
  id: integer('id').primaryKey(),
  name: text('name').notNull(),
  mealType: text('meal_type', {
    enum: ['breakfast', 'lunch', 'dinner', 'dessert', 'snack', 'pre_workout', 'post_workout']
  }).notNull(),
  date: datetime('date').notNull(),
  type: text('type', { enum: ['eaten', 'planned'] }).notNull(),
  components: text('components').notNull(),
  createdAt: datetime('created_at').defaultNow(),
});
