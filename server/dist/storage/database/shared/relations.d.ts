export declare const rectificationsRelations: import("drizzle-orm/relations").Relations<"rectifications", {
    hazard: import("drizzle-orm/relations").One<"hazards", true>;
    user: import("drizzle-orm/relations").One<"users", true>;
}>;
export declare const hazardsRelations: import("drizzle-orm/relations").Relations<"hazards", {
    rectifications: import("drizzle-orm/relations").Many<"rectifications">;
    user: import("drizzle-orm/relations").One<"users", true>;
}>;
export declare const usersRelations: import("drizzle-orm/relations").Relations<"users", {
    rectifications: import("drizzle-orm/relations").Many<"rectifications">;
    trainings: import("drizzle-orm/relations").Many<"trainings">;
    hazards: import("drizzle-orm/relations").Many<"hazards">;
    reports: import("drizzle-orm/relations").Many<"reports">;
}>;
export declare const trainingsRelations: import("drizzle-orm/relations").Relations<"trainings", {
    user: import("drizzle-orm/relations").One<"users", true>;
}>;
export declare const reportsRelations: import("drizzle-orm/relations").Relations<"reports", {
    user: import("drizzle-orm/relations").One<"users", true>;
}>;
