"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.reportsRelations = exports.trainingsRelations = exports.usersRelations = exports.hazardsRelations = exports.rectificationsRelations = void 0;
const relations_1 = require("drizzle-orm/relations");
const schema_1 = require("./schema");
exports.rectificationsRelations = (0, relations_1.relations)(schema_1.rectifications, ({ one }) => ({
    hazard: one(schema_1.hazards, {
        fields: [schema_1.rectifications.hazardId],
        references: [schema_1.hazards.id]
    }),
    user: one(schema_1.users, {
        fields: [schema_1.rectifications.userId],
        references: [schema_1.users.id]
    }),
}));
exports.hazardsRelations = (0, relations_1.relations)(schema_1.hazards, ({ one, many }) => ({
    rectifications: many(schema_1.rectifications),
    user: one(schema_1.users, {
        fields: [schema_1.hazards.userId],
        references: [schema_1.users.id]
    }),
}));
exports.usersRelations = (0, relations_1.relations)(schema_1.users, ({ many }) => ({
    rectifications: many(schema_1.rectifications),
    trainings: many(schema_1.trainings),
    hazards: many(schema_1.hazards),
    reports: many(schema_1.reports),
}));
exports.trainingsRelations = (0, relations_1.relations)(schema_1.trainings, ({ one }) => ({
    user: one(schema_1.users, {
        fields: [schema_1.trainings.userId],
        references: [schema_1.users.id]
    }),
}));
exports.reportsRelations = (0, relations_1.relations)(schema_1.reports, ({ one }) => ({
    user: one(schema_1.users, {
        fields: [schema_1.reports.userId],
        references: [schema_1.users.id]
    }),
}));
//# sourceMappingURL=relations.js.map