import {pgTable, text, real, timestamp, uuid, bigint, unique, pgEnum} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

export const meals = pgTable('meals', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: text('user_id').notNull(),
  name: text('name').notNull(),
  mealType: text('meal_type').notNull(),
  date: timestamp('date').notNull(),
  type: text('type').notNull(),
  components: text('components').notNull(),
  createdAt: timestamp('created_at').defaultNow()
});

export const chatTable = pgTable('chat', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

export const messageTable = pgTable('message', {
  id: uuid('id').primaryKey().defaultRandom(),
  chatId: uuid('chat_id').notNull().references(() => chatTable.id),
  createdAt: timestamp('created_at').defaultNow(),
  content: text('content').notNull(),
  role: text('role').notNull(),
  messageIndex: bigint("messageIndex", { mode: "bigint" }).notNull(),
}, (table) => {
  return {
    uniqueChatMessage: unique("unique_message_index").on(table.chatId, table.messageIndex),
  };
});

// Define relations
export const chatRelations = relations(chatTable, ({ many }) => ({
  messages: many(messageTable)
}));

export const messageRelations = relations(messageTable, ({ one }) => ({
  chat: one(chatTable, {
    fields: [messageTable.chatId],
    references: [chatTable.id],
  })
}));

export enum MealType {
  BREAKFAST = "breakfast",
  LUNCH = "lunch",
  DINNER = "dinner",
}

function enumToPgEnum<T extends Record<string, any>>(
    myEnum: T,
): [T[keyof T], ...T[keyof T][]] {
  return Object.values(myEnum).map((value: any) => `${value}`) as any
}

// must be exported for drizzle schema
export const mealTypeEnum = pgEnum("mealType", enumToPgEnum(MealType));

export const consumedTable = pgTable('consumed', {
  id: uuid('id').primaryKey().defaultRandom(),
  chatId: uuid('chat_id').notNull().references(() => chatTable.id),
  createdAt: timestamp('created_at').defaultNow(),
  userId: uuid('user_id').notNull(),

  mealType: mealTypeEnum("meal_type").notNull(),
  mealName: text("meal_name").notNull(),

  calories: real('calories').notNull(),
  fat_g: real('fat_g').notNull(),
  protein_g: real('protein_g').notNull(),
  carbs_g: real('carbs_g').notNull(),
});
