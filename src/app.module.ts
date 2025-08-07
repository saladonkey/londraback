import { AppController } from './app.controller'
import { MiddlewareConsumer, Module, RequestMethod } from '@nestjs/common'
import { ConfigModule, ConfigService } from '@nestjs/config'
import { APP_FILTER, APP_INTERCEPTOR } from '@nestjs/core'
import { HttpExceptionFilter } from './common/filters/http-exception.filter'
import { ScheduleModule } from '@nestjs/schedule'
import { CoreModule } from './core/core.module'
import { ApplicationModule } from './application/application.module'
import {
  ContentTypeMiddleware,
  DemoMiddleware,
  LoggerMiddleware,
} from './common/middlewares'
import { LoggerModule } from './core/logger'
import packageJson from '../package.json'
import { AppInterceptor } from './common/interceptors'

import dotenv from 'dotenv'
import {
  AUDIT_CONTEXT_ENABLED_FOR_DATABASE,
  AUDIT_CONTEXT_ENABLED_FOR_FILE,
  AUDIT_CONTEXT_LIST,
} from './core/logger/constants'
import { seconds, ThrottlerModule } from '@nestjs/throttler'
import { ThrottlerStorageRedisService } from '@nest-lab/throttler-storage-redis'
import { CustomThrottlerGuard } from './core/authentication/guards/throttler-custom.guard'

dotenv.config()

const loggingEnabled =
  typeof process.env.LOG_ENABLED === 'undefined'
    ? true
    : String(process.env.LOG_ENABLED) === 'true'

const logToConsoleEnabled = String(process.env.LOG_CONSOLE) === 'true'

const logToFileEnabled =
  typeof process.env.LOG_FILE_ENABLED === 'undefined'
    ? !!process.env.LOG_FILE_PATH || process.env.LOG_PATH
    : String(process.env.LOG_FILE_ENABLED) === 'true'

const logToLokiEnabled =
  typeof process.env.LOG_LOKI_ENABLED === 'undefined'
    ? !!process.env.LOG_LOKI_URL
    : String(process.env.LOG_LOKI_ENABLED) === 'true'

const logToDatabaseEnabled =
  typeof process.env.DB_ENABLED === 'undefined'
    ? !!process.env.DB_HOST
    : String(process.env.DB_ENABLED) === 'true'

@Module({
  imports: [
    LoggerModule.forRootAsync({
      enabled: loggingEnabled,
      console: logToConsoleEnabled,
      appName: packageJson.name,
      level: process.env.LOG_LEVEL,
      hide: '', // para ofuscar datos sensibles (Ej: hide = 'pin cvv bank_account')
      audit: AUDIT_CONTEXT_LIST.join(' '),
      fileParams:
        loggingEnabled && logToFileEnabled
          ? {
              path: process.env.LOG_FILE_PATH || process.env.LOG_PATH,
              size: process.env.LOG_FILE_SIZE || process.env.LOG_SIZE,
              rotateInterval:
                process.env.LOG_FILE_INTERVAL || process.env.LOG_INTERVAL,
            }
          : undefined,
      lokiParams:
        loggingEnabled && logToLokiEnabled
          ? {
              url: process.env.LOG_LOKI_URL,
              username: process.env.LOG_LOKI_USERNAME,
              password: process.env.LOG_LOKI_PASSWORD,
              batching: String(process.env.LOG_LOKI_BATCHING) === 'true',
              batchInterval: Number(process.env.LOG_LOKI_BATCH_INTERVAL),
            }
          : undefined,
      databaseParams:
        loggingEnabled && logToDatabaseEnabled
          ? {
              type: 'postgres',
              host: String(process.env.DB_HOST),
              port: Number(process.env.DB_PORT || '5432'),
              username: String(process.env.DB_USERNAME),
              password: String(process.env.DB_PASSWORD),
              database: String(process.env.DB_DATABASE),
              schema: process.env.DB_SCHEMA,
              extra: {
                max: process.env.DB_EXTRA_MAX,
                min: process.env.DB_EXTRA_MIN,
                idle: process.env.DB_EXTRA_IDLE,
              },
            }
          : undefined,
      auditForFile: AUDIT_CONTEXT_ENABLED_FOR_FILE.join(' '),
      auditForDB: AUDIT_CONTEXT_ENABLED_FOR_DATABASE.join(' '),
      levelForDB: 'warn',
    }),
    ConfigModule.forRoot(),
    ScheduleModule.forRoot(),
    ThrottlerModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        throttlers: [
          {
            name: 'default',
            ttl: seconds(Number(configService.get('THROTTLER_TTL')) || 60),
            limit: Number(configService.get('THROTTLER_LIMIT')) || 100,
          },
        ],
        storage: new ThrottlerStorageRedisService({
          host: configService.get('REDIS_URL'),
          port: configService.get('REDIS_PORT'),
          password: configService.get('REDIS_PASS'),
          tls:
            configService.get('REDIS_USE_SSL') === 'true'
              ? {
                  rejectUnauthorized:
                    configService.get('REDIS_VERIFY_SSL') === 'true',
                  servername: configService.get('REDIS_URL'),
                }
              : undefined,
          keyPrefix: 'londra:thr:',
        }),
      }),
    }),
    CoreModule,
    ApplicationModule,
  ],
  controllers: [AppController],
  providers: [
    {
      provide: APP_FILTER,
      useClass: HttpExceptionFilter,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: AppInterceptor,
    },
    CustomThrottlerGuard,
  ],
})
export class AppModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(LoggerMiddleware).forRoutes('*')
    consumer.apply(DemoMiddleware).forRoutes('*')
    consumer
      .apply(ContentTypeMiddleware)
      .forRoutes({ path: '*', method: RequestMethod.ALL })
  }
}
