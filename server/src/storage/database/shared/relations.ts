import { relations } from "drizzle-orm/relations";
import { hazards, rectifications, users, trainings, reports } from "./schema";

export const rectificationsRelations = relations(rectifications, ({one}) => ({
	hazard: one(hazards, {
		fields: [rectifications.hazardId],
		references: [hazards.id]
	}),
	user: one(users, {
		fields: [rectifications.userId],
		references: [users.id]
	}),
}));

export const hazardsRelations = relations(hazards, ({one, many}) => ({
	rectifications: many(rectifications),
	user: one(users, {
		fields: [hazards.userId],
		references: [users.id]
	}),
}));

export const usersRelations = relations(users, ({many}) => ({
	rectifications: many(rectifications),
	trainings: many(trainings),
	hazards: many(hazards),
	reports: many(reports),
}));

export const trainingsRelations = relations(trainings, ({one}) => ({
	user: one(users, {
		fields: [trainings.userId],
		references: [users.id]
	}),
}));

export const reportsRelations = relations(reports, ({one}) => ({
	user: one(users, {
		fields: [reports.userId],
		references: [users.id]
	}),
}));