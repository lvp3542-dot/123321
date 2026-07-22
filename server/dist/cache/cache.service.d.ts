export declare class CacheService {
    private cache;
    private readonly defaultTTL;
    get<T>(key: string): T | null;
    set<T>(key: string, data: T, ttlMs?: number): void;
    delete(key: string): void;
    deleteUserCache(userId: string): void;
    clear(): void;
    getStats(): {
        size: number;
        keys: string[];
    };
    cleanupExpired(): number;
}
