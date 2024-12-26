import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { relations } from 'drizzle-orm';

export const users = sqliteTable("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const flows = sqliteTable("flows", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  description: text("description"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const nodes = sqliteTable("nodes", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  flowId: integer("flow_id")
    .references(() => flows.id)
    .notNull(),
  type: text("type").notNull(),
  content: text("content").notNull(),
  nextNodeId: integer("next_node_id").references(() => nodes.id),
  order: integer("order").notNull(),
  createdAt: text("created_at").notNull(),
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