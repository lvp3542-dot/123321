import { pgTable, serial, timestamp, varchar, text, integer, boolean, jsonb, index, uuid } from "drizzle-orm/pg-core"
import { sql } from "drizzle-orm"

// 系统表 - 不要删除
export const healthCheck = pgTable("health_check", {
  id: serial().notNull(),
  updated_at: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow(),
});

// 用户表 - 存储用户基本信息
export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().default(sql`auth.uid()`),
    username: varchar("username", { length: 50 }).notNull().unique(),
    role: varchar("role", { length: 20 }).notNull().default('safety_officer'),
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updated_at: timestamp("updated_at", { withTimezone: true }),
  },
  (table) => [
    index("users_username_idx").on(table.username),
  ]
);

// 隐患表 - 记录安全隐患
export const hazards = pgTable(
  "hazards",
  {
    id: serial().primaryKey(),
    user_id: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    type: varchar("type", { length: 50 }).notNull(),
    level: varchar("level", { length: 20 }).notNull(),
    location: varchar("location", { length: 100 }).notNull(),
    description: text("description").notNull(),
    status: varchar("status", { length: 20 }).notNull().default('pending'),
    deadline: varchar("deadline", { length: 20 }),
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updated_at: timestamp("updated_at", { withTimezone: true }),
  },
  (table) => [
    index("hazards_user_id_idx").on(table.user_id),
    index("hazards_status_idx").on(table.status),
    index("hazards_created_at_idx").on(table.created_at),
    index("hazards_level_idx").on(table.level),
  ]
);

// 整改表 - 记录隐患整改过程
export const rectifications = pgTable(
  "rectifications",
  {
    id: serial().primaryKey(),
    hazard_id: integer("hazard_id").notNull().references(() => hazards.id, { onDelete: "cascade" }),
    user_id: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    measure: text("measure").notNull(),
    progress: integer("progress").notNull().default(0),
    status: varchar("status", { length: 20 }).notNull().default('in_progress'),
    completed_at: timestamp("completed_at", { withTimezone: true }),
    verified_at: timestamp("verified_at", { withTimezone: true }),
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updated_at: timestamp("updated_at", { withTimezone: true }),
  },
  (table) => [
    index("rectifications_hazard_id_idx").on(table.hazard_id),
    index("rectifications_user_id_idx").on(table.user_id),
    index("rectifications_status_idx").on(table.status),
  ]
);

// 培训表 - 记录安全培训活动
export const trainings = pgTable(
  "trainings",
  {
    id: serial().primaryKey(),
    user_id: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    title: varchar("title", { length: 100 }).notNull(),
    content: text("content").notNull(),
    participants: integer("participants").notNull().default(0),
    duration: integer("duration").notNull().default(0),
    training_date: varchar("training_date", { length: 20 }).notNull(),
    effect_score: integer("effect_score").default(5),
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updated_at: timestamp("updated_at", { withTimezone: true }),
  },
  (table) => [
    index("trainings_user_id_idx").on(table.user_id),
    index("trainings_training_date_idx").on(table.training_date),
  ]
);

// 报告表 - 存储生成的安全报告
export const reports = pgTable(
  "reports",
  {
    id: serial().primaryKey(),
    user_id: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    title: varchar("title", { length: 100 }).notNull(),
    type: varchar("type", { length: 20 }).notNull(),
    content: jsonb("content").notNull(),
    generated_at: timestamp("generated_at", { withTimezone: true }).defaultNow().notNull(),
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("reports_user_id_idx").on(table.user_id),
    index("reports_type_idx").on(table.type),
    index("reports_generated_at_idx").on(table.generated_at),
  ]
);