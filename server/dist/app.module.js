"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppModule = void 0;
const common_1 = require("@nestjs/common");
const app_controller_1 = require("./app.controller");
const app_service_1 = require("./app.service");
const auth_module_1 = require("./auth/auth.module");
const hazards_module_1 = require("./hazards/hazards.module");
const trainings_module_1 = require("./trainings/trainings.module");
const rectifications_module_1 = require("./rectifications/rectifications.module");
const reports_module_1 = require("./reports/reports.module");
const credits_module_1 = require("./credits/credits.module");
const chat_module_1 = require("./chat/chat.module");
const knowledge_module_1 = require("./knowledge/knowledge.module");
const admin_module_1 = require("./admin/admin.module");
const feedback_module_1 = require("./feedback/feedback.module");
const exemption_module_1 = require("./exemption/exemption.module");
const security_module_1 = require("./security/security.module");
const profiles_module_1 = require("./profiles/profiles.module");
const import_module_1 = require("./import/import.module");
const cache_module_1 = require("./cache/cache.module");
let AppModule = class AppModule {
};
exports.AppModule = AppModule;
exports.AppModule = AppModule = __decorate([
    (0, common_1.Module)({
        imports: [
            cache_module_1.CacheModule,
            security_module_1.SecurityModule,
            profiles_module_1.ProfilesModule,
            import_module_1.ImportModule,
            auth_module_1.AuthModule,
            hazards_module_1.HazardsModule,
            trainings_module_1.TrainingsModule,
            rectifications_module_1.RectificationsModule,
            reports_module_1.ReportsModule,
            credits_module_1.CreditsModule,
            chat_module_1.ChatModule,
            knowledge_module_1.KnowledgeModule,
            admin_module_1.AdminModule,
            feedback_module_1.FeedbackModule,
            exemption_module_1.ExemptionModule,
        ],
        controllers: [app_controller_1.AppController],
        providers: [app_service_1.AppService],
    })
], AppModule);
//# sourceMappingURL=app.module.js.map