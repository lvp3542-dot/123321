import { Module, Global } from '@nestjs/common';
import { CacheService } from './cache.service';

@Global() // 全局模块，所有模块都可以使用
@Module({
  providers: [CacheService],
  exports: [CacheService],
})
export class CacheModule {}