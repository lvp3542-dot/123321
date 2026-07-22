import { pgTable, serial, timestamp, index, foreignKey, pgPolicy, integer, uuid, text, varchar, unique, jsonb } from "drizzle-orm/pg-core"
import { sql } from "drizzle-orm"



export const healthCheck = pgTable("health_check", {
	id: serial().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow(),
});

export const rectifications = pgTable("rectifications", {
	id: serial().primaryKey().notNull(),
	hazardId: integer("hazard_id").notNull(),
	userId: uuid("user_id").notNull(),
	measure: text().notNull(),
	progress: integer().default(0).notNull(),
	status: varchar({ length: 20 }).default('in_progress').notNull(),
	completedAt: timestamp("completed_at", { withTimezone: true, mode: 'string' }),
	verifiedAt: timestamp("verified_at", { withTimezone: true, mode: 'string' }),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }),
}, (table) => [
	index("rectifications_hazard_id_idx").using("btree", table.hazardId.asc().nullsLast().op("int4_ops")),
	index("rectifications_status_idx").using("btree", table.status.asc().nullsLast().op("text_ops")),
	index("rectifications_user_id_idx").using("btree", table.userId.asc().nullsLast().op("uuid_ops")),
	foreignKey({
			columns: [table.hazardId],
			foreignColumns: [hazards.id],
			name: "rectifications_hazard_id_hazards_id_fk"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "rectifications_user_id_users_id_fk"
		}).onDelete("cascade"),
	pgPolicy("rectifications_用户删除自己的数据", { as: "permissive", for: "delete", to: ["public"], using: sql`(( SELECT auth.uid() AS uid) = user_id)` }),
	pgPolicy("rectifications_用户插入自己的数据", { as: "permissive", for: "insert", to: ["public"] }),
	pgPolicy("rectifications_用户更新自己的数据", { as: "permissive", for: "update", to: ["public"] }),
	pgPolicy("rectifications_用户读取自己的数据", { as: "permissive", for: "select", to: ["public"] }),
]);

export const trainings = pgTable("trainings", {
	id: serial().primaryKey().notNull(),
	userId: uuid("user_id").notNull(),
	title: varchar({ length: 100 }).notNull(),
	content: text().notNull(),
	participants: integer().default(0).notNull(),
	duration: integer().default(0).notNull(),
	trainingDate: varchar("training_date", { length: 20 }).notNull(),
	effectScore: integer("effect_score").default(5),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }),
}, (table) => [
	index("trainings_training_date_idx").using("btree", table.trainingDate.asc().nullsLast().op("text_ops")),
	index("trainings_user_id_idx").using("btree", table.userId.asc().nullsLast().op("uuid_ops")),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "trainings_user_id_users_id_fk"
		}).onDelete("cascade"),
	pgPolicy("trainings_用户删除自己的数据", { as: "permissive", for: "delete", to: ["public"], using: sql`(( SELECT auth.uid() AS uid) = user_id)` }),
	pgPolicy("trainings_用户插入自己的数据", { as: "permissive", for: "insert", to: ["public"] }),
	pgPolicy("trainings_用户更新自己的数据", { as: "permissive", for: "update", to: ["public"] }),
	pgPolicy("trainings_用户读取自己的数据", { as: "permissive", for: "select", to: ["public"] }),
]);

export const users = pgTable("users", {
	id: uuid().default(sql`auth.uid()`).primaryKey().notNull(),
	username: varchar({ length: 50 }).notNull(),
	role: varchar({ length: 20 }).default('safety_officer').notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }),
}, (table) => [
	index("users_username_idx").using("btree", table.username.asc().nullsLast().op("text_ops")),
	unique("users_username_unique").on(table.username),
]);

export const hazards = pgTable("hazards", {
	id: serial().primaryKey().notNull(),
	userId: uuid("user_id").notNull(),
	type: varchar({ length: 50 }).notNull(),
	level: varchar({ length: 20 }).notNull(),
	location: varchar({ length: 100 }).notNull(),
	description: text().notNull(),
	status: varchar({ length: 20 }).default('pending').notNull(),
	deadline: varchar({ length: 20 }),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }),
}, (table) => [
	index("hazards_created_at_idx").using("btree", table.createdAt.asc().nullsLast().op("timestamptz_ops")),
	index("hazards_level_idx").using("btree", table.level.asc().nullsLast().op("text_ops")),
	index("hazards_status_idx").using("btree", table.status.asc().nullsLast().op("text_ops")),
	index("hazards_user_id_idx").using("btree", table.userId.asc().nullsLast().op("uuid_ops")),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "hazards_user_id_users_id_fk"
		}).onDelete("cascade"),
	pgPolicy("hazards_用户删除自己的数据", { as: "permissive", for: "delete", to: ["public"], using: sql`(( SELECT auth.uid() AS uid) = user_id)` }),
	pgPolicy("hazards_用户插入自己的数据", { as: "permissive", for: "insert", to: ["public"] }),
	pgPolicy("hazards_用户更新自己的数据", { as: "permissive", for: "update", to: ["public"] }),
	pgPolicy("hazards_用户读取自己的数据", { as: "permissive", for: "select", to: ["public"] }),
]);

export const reports = pgTable("reports", {
	id: serial().primaryKey().notNull(),
	userId: uuid("user_id").notNull(),
	title: varchar({ length: 100 }).notNull(),
	type: varchar({ length: 20 }).notNull(),
	content: jsonb().notNull(),
	generatedAt: timestamp("generated_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	index("reports_generated_at_idx").using("btree", table.generatedAt.asc().nullsLast().op("timestamptz_ops")),
	index("reports_type_idx").using("btree", table.type.asc().nullsLast().op("text_ops")),
	index("reports_user_id_idx").using("btree", table.userId.asc().nullsLast().op("uuid_ops")),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "reports_user_id_users_id_fk"
		}).onDelete("cascade"),
	pgPolicy("reports_用户删除自己的数据", { as: "permissive", for: "delete", to: ["public"], using: sql`(( SELECT auth.uid() AS uid) = user_id)` }),
	pgPolicy("reports_用户插入自己的数据", { as: "permissive", for: "insert", to: ["public"] }),
	pgPolicy("reports_用户更新自己的数据", { as: "permissive", for: "update", to: ["public"] }),
	pgPolicy("reports_用户读取自己的数据", { as: "permissive", for: "select", to: ["public"] }),
]);
