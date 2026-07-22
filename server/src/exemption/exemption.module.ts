import { Module } from '@nestjs/common';
import { ExemptionController } from './exemption.controller';
import { ExemptionService } from './exemption.service';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [AuthModule],
  controllers: [ExemptionController],
  providers: [ExemptionService],
})
export class ExemptionModule {}