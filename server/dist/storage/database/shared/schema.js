"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.reports = exports.hazards = exports.users = exports.trainings = exports.rectifications = exports.healthCheck = void 0;
const pg_core_1 = require("drizzle-orm/pg-core");
const drizzle_orm_1 = require("drizzle-orm");
exports.healthCheck = (0, pg_core_1.pgTable)("health_check", {
    id: (0, pg_core_1.serial)().notNull(),
    updatedAt: (0, pg_core_1.timestamp)("updated_at", { withTimezone: true, mode: 'string' }).defaultNow(),
});
exports.rectifications = (0, pg_core_1.pgTable)("rectifications", {
    id: (0, pg_core_1.serial)().primaryKey().notNull(),
    hazardId: (0, pg_core_1.integer)("hazard_id").notNull(),
    userId: (0, pg_core_1.uuid)("user_id").notNull(),
    measure: (0, pg_core_1.text)().notNull(),
    progress: (0, pg_core_1.integer)().default(0).notNull(),
    status: (0, pg_core_1.varchar)({ length: 20 }).default('in_progress').notNull(),
    completedAt: (0, pg_core_1.timestamp)("completed_at", { withTimezone: true, mode: 'string' }),
    verifiedAt: (0, pg_core_1.timestamp)("verified_at", { withTimezone: true, mode: 'string' }),
    createdAt: (0, pg_core_1.timestamp)("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
    updatedAt: (0, pg_core_1.timestamp)("updated_at", { withTimezone: true, mode: 'string' }),
}, (table) => [
    (0, pg_core_1.index)("rectifications_hazard_id_idx").using("btree", table.hazardId.asc().nullsLast().op("int4_ops")),
    (0, pg_core_1.index)("rectifications_status_idx").using("btree", table.status.asc().nullsLast().op("text_ops")),
    (0, pg_core_1.index)("rectifications_user_id_idx").using("btree", table.userId.asc().nullsLast().op("uuid_ops")),
    (0, pg_core_1.foreignKey)({
        columns: [table.hazardId],
        foreignColumns: [exports.hazards.id],
        name: "rectifications_hazard_id_hazards_id_fk"
    }).onDelete("cascade"),
    (0, pg_core_1.foreignKey)({
        columns: [table.userId],
        foreignColumns: [exports.users.id],
        name: "rectifications_user_id_users_id_fk"
    }).onDelete("cascade"),
    (0, pg_core_1.pgPolicy)("rectifications_用户删除自己的数据", { as: "permissive", for: "delete", to: ["public"], using: (0, drizzle_orm_1.sql) `(( SELECT auth.uid() AS uid) = user_id)` }),
    (0, pg_core_1.pgPolicy)("rectifications_用户插入自己的数据", { as: "permissive", for: "insert", to: ["public"] }),
    (0, pg_core_1.pgPolicy)("rectifications_用户更新自己的数据", { as: "permissive", for: "update", to: ["public"] }),
    (0, pg_core_1.pgPolicy)("rectifications_用户读取自己的数据", { as: "permissive", for: "select", to: ["public"] }),
]);
exports.trainings = (0, pg_core_1.pgTable)("trainings", {
    id: (0, pg_core_1.serial)().primaryKey().notNull(),
    userId: (0, pg_core_1.uuid)("user_id").notNull(),
    title: (0, pg_core_1.varchar)({ length: 100 }).notNull(),
    content: (0, pg_core_1.text)().notNull(),
    participants: (0, pg_core_1.integer)().default(0).notNull(),
    duration: (0, pg_core_1.integer)().default(0).notNull(),
    trainingDate: (0, pg_core_1.varchar)("training_date", { length: 20 }).notNull(),
    effectScore: (0, pg_core_1.integer)("effect_score").default(5),
    createdAt: (0, pg_core_1.timestamp)("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
    updatedAt: (0, pg_core_1.timestamp)("updated_at", { withTimezone: true, mode: 'string' }),
}, (table) => [
    (0, pg_core_1.index)("trainings_training_date_idx").using("btree", table.trainingDate.asc().nullsLast().op("text_ops")),
    (0, pg_core_1.index)("trainings_user_id_idx").using("btree", table.userId.asc().nullsLast().op("uuid_ops")),
    (0, pg_core_1.foreignKey)({
        columns: [table.userId],
        foreignColumns: [exports.users.id],
        name: "trainings_user_id_users_id_fk"
    }).onDelete("cascade"),
    (0, pg_core_1.pgPolicy)("trainings_用户删除自己的数据", { as: "permissive", for: "delete", to: ["public"], using: (0, drizzle_orm_1.sql) `(( SELECT auth.uid() AS uid) = user_id)` }),
    (0, pg_core_1.pgPolicy)("trainings_用户插入自己的数据", { as: "permissive", for: "insert", to: ["public"] }),
    (0, pg_core_1.pgPolicy)("trainings_用户更新自己的数据", { as: "permissive", for: "update", to: ["public"] }),
    (0, pg_core_1.pgPolicy)("trainings_用户读取自己的数据", { as: "permissive", for: "select", to: ["public"] }),
]);
exports.users = (0, pg_core_1.pgTable)("users", {
    id: (0, pg_core_1.uuid)().default((0, drizzle_orm_1.sql) `auth.uid()`).primaryKey().notNull(),
    username: (0, pg_core_1.varchar)({ length: 50 }).notNull(),
    role: (0, pg_core_1.varchar)({ length: 20 }).default('safety_officer').notNull(),
    createdAt: (0, pg_core_1.timestamp)("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
    updatedAt: (0, pg_core_1.timestamp)("updated_at", { withTimezone: true, mode: 'string' }),
}, (table) => [
    (0, pg_core_1.index)("users_username_idx").using("btree", table.username.asc().nullsLast().op("text_ops")),
    (0, pg_core_1.unique)("users_username_unique").on(table.username),
]);
exports.hazards = (0, pg_core_1.pgTable)("hazards", {
    id: (0, pg_core_1.serial)().primaryKey().notNull(),
    userId: (0, pg_core_1.uuid)("user_id").notNull(),
    type: (0, pg_core_1.varchar)({ length: 50 }).notNull(),
    level: (0, pg_core_1.varchar)({ length: 20 }).notNull(),
    location: (0, pg_core_1.varchar)({ length: 100 }).notNull(),
    description: (0, pg_core_1.text)().notNull(),
    status: (0, pg_core_1.varchar)({ length: 20 }).default('pending').notNull(),
    deadline: (0, pg_core_1.varchar)({ length: 20 }),
    createdAt: (0, pg_core_1.timestamp)("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
    updatedAt: (0, pg_core_1.timestamp)("updated_at", { withTimezone: true, mode: 'string' }),
}, (table) => [
    (0, pg_core_1.index)("hazards_created_at_idx").using("btree", table.createdAt.asc().nullsLast().op("timestamptz_ops")),
    (0, pg_core_1.index)("hazards_level_idx").using("btree", table.level.asc().nullsLast().op("text_ops")),
    (0, pg_core_1.index)("hazards_status_idx").using("btree", table.status.asc().nullsLast().op("text_ops")),
    (0, pg_core_1.index)("hazards_user_id_idx").using("btree", table.userId.asc().nullsLast().op("uuid_ops")),
    (0, pg_core_1.foreignKey)({
        columns: [table.userId],
        foreignColumns: [exports.users.id],
        name: "hazards_user_id_users_id_fk"
    }).onDelete("cascade"),
    (0, pg_core_1.pgPolicy)("hazards_用户删除自己的数据", { as: "permissive", for: "delete", to: ["public"], using: (0, drizzle_orm_1.sql) `(( SELECT auth.uid() AS uid) = user_id)` }),
    (0, pg_core_1.pgPolicy)("hazards_用户插入自己的数据", { as: "permissive", for: "insert", to: ["public"] }),
    (0, pg_core_1.pgPolicy)("hazards_用户更新自己的数据", { as: "permissive", for: "update", to: ["public"] }),
    (0, pg_core_1.pgPolicy)("hazards_用户读取自己的数据", { as: "permissive", for: "select", to: ["public"] }),
]);
exports.reports = (0, pg_core_1.pgTable)("reports", {
    id: (0, pg_core_1.serial)().primaryKey().notNull(),
    userId: (0, pg_core_1.uuid)("user_id").notNull(),
    title: (0, pg_core_1.varchar)({ length: 100 }).notNull(),
    type: (0, pg_core_1.varchar)({ length: 20 }).notNull(),
    content: (0, pg_core_1.jsonb)().notNull(),
    generatedAt: (0, pg_core_1.timestamp)("generated_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
    createdAt: (0, pg_core_1.timestamp)("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
    (0, pg_core_1.index)("reports_generated_at_idx").using("btree", table.generatedAt.asc().nullsLast().op("timestamptz_ops")),
    (0, pg_core_1.index)("reports_type_idx").using("btree", table.type.asc().nullsLast().op("text_ops")),
    (0, pg_core_1.index)("reports_user_id_idx").using("btree", table.userId.asc().nullsLast().op("uuid_ops")),
    (0, pg_core_1.foreignKey)({
        columns: [table.userId],
        foreignColumns: [exports.users.id],
        name: "reports_user_id_users_id_fk"
    }).onDelete("cascade"),
    (0, pg_core_1.pgPolicy)("reports_用户删除自己的数据", { as: "permissive", for: "delete", to: ["public"], using: (0, drizzle_orm_1.sql) `(( SELECT auth.uid() AS uid) = user_id)` }),
    (0, pg_core_1.pgPolicy)("reports_用户插入自己的数据", { as: "permissive", for: "insert", to: ["public"] }),
    (0, pg_core_1.pgPolicy)("reports_用户更新自己的数据", { as: "permissive", for: "update", to: ["public"] }),
    (0, pg_core_1.pgPolicy)("reports_用户读取自己的数据", { as: "permissive", for: "select", to: ["public"] }),
]);
//# sourceMappingURL=schema.js.map