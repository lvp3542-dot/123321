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

@Module({
  imports: [
    AuthModule,
    HazardsModule,
    TrainingsModule,
    RectificationsModule,
    ReportsModule,
    CreditsModule,
    ChatModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}