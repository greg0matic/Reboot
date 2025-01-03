import { pgTable, text, serial, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";

export const meals = pgTable("meals", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  mealType: text("meal_type").notNull(),
  date: timestamp("date").notNull(),
  type: text("type").notNull(),
  components: text("components").notNull(),
  createdAt: timestamp("created_at").defaultNow()
});

export const insertMealSchema = createInsertSchema(meals);
export const selectMealSchema = createSelectSchema(meals);
export type InsertMeal = typeof meals.$inferInsert;
export type SelectMeal = typeof meals.$inferSelect;