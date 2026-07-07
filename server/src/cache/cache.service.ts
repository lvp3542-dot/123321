import { Injectable } from '@nestjs/common';

// 简单内存缓存服务 - 用于高频查询数据
// 适用场景：积分余额、统计数据、知识库内容等
// 不引入Redis等外部依赖，保持项目轻量

interface CacheItem<T> {
  data: T;
  expireAt: number;
}

@Injectable()
export class CacheService {
  private cache = new Map<string, CacheItem<any>>();
  
  // 默认缓存时间（毫秒）
  private readonly defaultTTL = {
    balance: 60 * 1000,       // 积分余额：1分钟（频繁变化，短缓存）
    statistics: 5 * 60 * 1000, // 统计数据：5分钟（变化较慢）
    knowledge: 10 * 60 * 1000, // 知识库：10分钟（很少变化）
    packages: 30 * 60 * 1000,  // 充值套餐：30分钟（几乎不变）
  };

  // 获取缓存
  get<T>(key: string): T | null {
    const item = this.cache.get(key);
    if (!item) return null;
    
    // 检查是否过期
    if (Date.now() > item.expireAt) {
      this.cache.delete(key);
      return null;
    }
    
    return item.data as T;
  }

  // 设置缓存
  set<T>(key: string, data: T, ttlMs?: number): void {
    const ttl = ttlMs || this.defaultTTL[key.split(':')[0]] || 60 * 1000;
    this.cache.set(key, {
      data,
      expireAt: Date.now() + ttl,
    });
  }

  // 删除缓存（数据变化时需要手动清除）
  delete(key: string): void {
    this.cache.delete(key);
  }

  // 删除用户相关的所有缓存
  deleteUserCache(userId: string): void {
    // 删除该用户的所有缓存项
    for (const key of this.cache.keys()) {
      if (key.includes(userId)) {
        this.cache.delete(key);
      }
    }
  }

  // 清除所有缓存
  clear(): void {
    this.cache.clear();
  }

  // 获取缓存统计信息
  getStats(): { size: number; keys: string[] } {
    return {
      size: this.cache.size,
      keys: Array.from(this.cache.keys()),
    };
  }

  // 定期清理过期缓存（每小时执行一次）
  cleanupExpired(): number {
    const now = Date.now();
    let cleaned = 0;
    
    for (const [key, item] of this.cache.entries()) {
      if (now > item.expireAt) {
        this.cache.delete(key);
        cleaned++;
      }
    }
    
    return cleaned;
  }
}