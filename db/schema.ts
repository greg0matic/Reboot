import { pgTable, text, serial, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { relations } from 'drizzle-orm';

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").unique().notNull(),
  password: text("password").notNull(),
});

export const flows = pgTable("flows", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const nodes = pgTable("nodes", {
  id: serial("id").primaryKey(),
  flowId: integer("flow_id").references(() => flows.id).notNull(),
  type: text("type", { enum: ['user', 'assistant', 'system'] }).notNull(),
  content: text("content").notNull(),
  nextNodeId: integer("next_node_id"),
  order: integer("order").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const flowsRelations = relations(flows, ({ many }) => ({
  nodes: many(nodes),
}));

export const nodesRelations = relations(nodes, ({ one }) => ({
  flow: one(flows, {
    fields: [nodes.flowId],
    references: [flows.id],
  }),
  nextNode: one(nodes, {
    fields: [nodes.nextNodeId],
    references: [nodes.id],
  }),
}));

// Schema validation
export const insertUserSchema = createInsertSchema(users);
export const selectUserSchema = createSelectSchema(users);
export const insertFlowSchema = createInsertSchema(flows);
export const selectFlowSchema = createSelectSchema(flows);
export const insertNodeSchema = createInsertSchema(nodes);
export const selectNodeSchema = createSelectSchema(nodes);

// Types
export type InsertUser = typeof users.$inferInsert;
export type SelectUser = typeof users.$inferSelect;
export type InsertFlow = typeof flows.$inferInsert;
export type SelectFlow = typeof flows.$inferSelect;
export type InsertNode = typeof nodes.$inferInsert;
export type SelectNode = typeof nodes.$inferSelect;
