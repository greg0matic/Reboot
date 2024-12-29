export const meals = pgTable('meals', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  mealType: text('meal_type', {
    enum: ['breakfast', 'lunch', 'dinner', 'dessert', 'snack', 'pre_workout', 'post_workout']
  }).notNull(),
});