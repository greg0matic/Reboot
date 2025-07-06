import {pgTable, text, real, timestamp, uuid, bigint, unique, pgEnum} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import {MealType} from "../shared/schema";

export const chatTable = pgTable('chat', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
}).enableRLS();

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
}).enableRLS();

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
  timezone: text("timezone").notNull(),
  userId: uuid('user_id').notNull(),

  mealType: mealTypeEnum("meal_type").notNull(),
  mealName: text("meal_name").notNull(),

  calories: real('calories').notNull(),
  fat_g: real('fat_g').notNull(),
  protein_g: real('protein_g').notNull(),
  carbs_g: real('carbs_g').notNull(),
}).enableRLS();

export const weighTable = pgTable('weigh', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
  timezone: text("timezone").notNull(),
  weight_kg: real('weight_kg').notNull(),
}).enableRLS();


export const memoryTable = pgTable('memory', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: text('user_id').notNull(),
  notes: text("notes").notNull(),
}).enableRLS();
```

```
import {pgTable, text, real, timestamp, uuid, bigint, unique, pgEnum} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import {MealType} from "../shared/schema";

export const chatTable = pgTable('chat', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
}).enableRLS();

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
}).enableRLS();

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
  timezone: text("timezone").notNull(),
  userId: uuid('user_id').notNull(),

  mealType: mealTypeEnum("meal_type").notNull(),
  mealName: text("meal_name").notNull(),

  calories: real('calories').notNull(),
  fat_g: real('fat_g').notNull(),
  protein_g: real('protein_g').notNull(),
  carbs_g: real('carbs_g').notNull(),
}).enableRLS();

export const weighTable = pgTable('weigh', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
  timezone: text("timezone").notNull(),
  weight_kg: real('weight_kg').notNull(),
}).enableRLS();


export const memoryTable = pgTable('memory', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: text('user_id').notNull(),
  notes: text("notes").notNull(),
}).enableRLS();