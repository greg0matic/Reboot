import {pgTable, text, integer, timestamp, uuid, bigint, unique} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

export const users = pgTable('users', {
  id: text('id').primaryKey(),
  username: text('username').notNull().unique(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  name: text('name'),
  targetCalories: integer('target_calories'),
  targetProtein: integer('target_protein'),
  createdAt: timestamp('created_at').defaultNow()
});

export const meals = pgTable('meals', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: text('user_id').notNull().references(() => users.id),
  name: text('name').notNull(),
  mealType: text('meal_type').notNull(),
  date: timestamp('date').notNull(),
  type: text('type').notNull(),
  components: text('components').notNull(),
  createdAt: timestamp('created_at').defaultNow()
});

export const chatTable = pgTable('chat', {
  id: uuid('id').primaryKey().defaultRandom(),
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

export const consumedTable = pgTable('consumed', {
  id: uuid('id').primaryKey().defaultRandom(),
  chatId: uuid('chat_id').notNull().references(() => chatTable.id),
  createdAt: timestamp('created_at').defaultNow(),
  // userId: text('user_id').notNull().references(() => users.id),
});
