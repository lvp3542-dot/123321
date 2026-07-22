"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.RectificationsModule = void 0;
const common_1 = require("@nestjs/common");
const rectifications_controller_1 = require("./rectifications.controller");
const rectifications_service_1 = require("./rectifications.service");
let RectificationsModule = class RectificationsModule {
};
exports.RectificationsModule = RectificationsModule;
exports.RectificationsModule = RectificationsModule = __decorate([
    (0, common_1.Module)({
        controllers: [rectifications_controller_1.RectificationsController],
        providers: [rectifications_service_1.RectificationsService],
    })
], RectificationsModule);
//# sourceMappingURL=rectifications.module.js.map