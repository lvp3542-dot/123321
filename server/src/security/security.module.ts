import { Module, Global } from '@nestjs/common';
import { RateLimitGuard, DataIsolationGuard, DeviceLimitService } from './security.guard';

@Global()
@Module({
  providers: [RateLimitGuard, DataIsolationGuard, DeviceLimitService],
  exports: [RateLimitGuard, DataIsolationGuard, DeviceLimitService],
})
export class SecurityModule {}