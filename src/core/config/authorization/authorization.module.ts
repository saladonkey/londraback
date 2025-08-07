import TypeORMAdapter from 'typeorm-adapter'
import { Module } from '@nestjs/common'
import { AUTHZ_ENFORCER, AuthZModule } from 'nest-authz'
import { join } from 'path'
import { newEnforcer } from 'casbin'
import { ConfigModule, ConfigService } from '@nestjs/config'
import { RedisWatcher } from '@casbin/redis-watcher'
import { LoggerService } from '../../logger'

const logger = LoggerService.getInstance()
@Module({
  imports: [
    ConfigModule,
    AuthZModule.register({
      imports: [ConfigModule],
      enforcerProvider: {
        provide: AUTHZ_ENFORCER,
        useFactory: async (configService: ConfigService) => {
          const adapter = await TypeORMAdapter.newAdapter({
            type: 'postgres',
            host: configService.get('DB_HOST'),
            port: configService.get('DB_PORT'),
            username: configService.get('DB_USERNAME'),
            password: configService.get('DB_PASSWORD'),
            database: configService.get('DB_DATABASE'),
            schema: configService.get('DB_SCHEMA_USUARIOS'),
            logging: false,
            synchronize: false,
            ssl:
              configService.get('DB_USE_SSL') === 'true'
                ? {
                    rejectUnauthorized:
                      configService.get('DB_VERIFY_SSL') === 'true',
                  }
                : false,
            extra: {
              max: configService.get('DB_EXTRA_MAX'),
              min: configService.get('DB_EXTRA_MIN'),
              idle: configService.get('DB_EXTRA_IDLE'),
            },
          })
          const enforcer = await newEnforcer(
            join(__dirname, 'model.conf'),
            adapter
          )
          const configRedis = {
            host: configService.get<string>('REDIS_URL'),
            port: configService.get<number>('REDIS_PORT'),
            password: configService.get<string>('REDIS_PASS'),
            ...(configService.get('REDIS_USE_SSL') === 'true'
              ? {
                  tls: {
                    rejectUnauthorized:
                      configService.get('REDIS_VERIFY_SSL') === 'true',
                    servername: configService.get<string>('REDIS_URL'),
                  },
                }
              : {}),
          }
          try {
            const watcher = await RedisWatcher.newWatcher(configRedis)
            enforcer.setWatcher(watcher)
            watcher.setUpdateCallback(async () => {
              await enforcer.loadPolicy()
            })
          } catch (error) {
            logger.error(`Error al intentar conectar con redis: ${error}`)
          }

          enforcer.enableLog(false)
          await enforcer.loadPolicy()
          return enforcer
        },
        inject: [ConfigService],
      },
      userFromContext: (ctx) => {
        const request = ctx.switchToHttp().getRequest()
        return request.user && request.user.username
      },
    }),
  ],
})
export class AuthorizationConfigModule {}
