import { Module } from '@nestjs/common';
import { AppController } from '@/app.controller';
import { AppService } from '@/app.service';
import { AuthModule } from '@/auth/auth.module';
import { HazardsModule } from '@/hazards/hazards.module';
import { TrainingsModule } from '@/trainings/trainings.module';
import { RectificationsModule } from '@/rectifications/rectifications.module';
import { ReportsModule } from '@/reports/reports.module';
import { CreditsModule } from '@/credits/credits.module';
import { ChatModule } from '@/chat/chat.module';
import { KnowledgeModule } from '@/knowledge/knowledge.module';
import { AdminModule } from '@/admin/admin.module';
import { FeedbackModule } from '@/feedback/feedback.module';
import { ExemptionModule } from '@/exemption/exemption.module';
import { SecurityModule } from '@/security/security.module';
import { ProfilesModule } from '@/profiles/profiles.module';
import { ImportModule } from '@/import/import.module';
import { CacheModule } from '@/cache/cache.module';

@Module({
  imports: [
    CacheModule, // 全局缓存模块
    SecurityModule,
    ProfilesModule,
    ImportModule,
    AuthModule,
    HazardsModule,
    TrainingsModule,
    RectificationsModule,
    ReportsModule,
    CreditsModule,
    ChatModule,
    KnowledgeModule,
    AdminModule,
    FeedbackModule,
    ExemptionModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}