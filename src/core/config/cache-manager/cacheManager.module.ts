import { Module } from '@nestjs/common'
import { CacheModule } from '@nestjs/cache-manager'
import { redisStore } from 'cache-manager-redis-yet'
import { ConfigModule, ConfigService } from '@nestjs/config'

@Module({
  imports: [
    CacheModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      isGlobal: true,
      useFactory: async () => ({
        store: await redisStore({
          socket: {
            host: process.env.REDIS_URL,
            port: Number(process.env.REDIS_PORT),
            ...(process.env.REDIS_USE_SSL === 'true'
              ? {
                  tls: process.env.REDIS_VERIFY_SSL === 'true',
                  servername: process.env.REDIS_URL,
                }
              : {}),
          },
          password: process.env.REDIS_PASS,
        }),
      }),
    }),
  ],
})
export class CacheManagerModule {}
