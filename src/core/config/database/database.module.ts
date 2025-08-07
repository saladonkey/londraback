import { LoggerService, SQLLogger, QueryExecutionTime } from '../../logger'
import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { ConfigModule, ConfigService } from '@nestjs/config'

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: configService.get('DB_HOST'),
        port: configService.get('DB_PORT'),
        username: configService.get('DB_USERNAME'),
        password: configService.get('DB_PASSWORD'),
        database: configService.get('DB_DATABASE'),
        entities: [__dirname + '../../../../**/*.entity{.ts,.js}'],
        keepConnectionAlive: true,
        extra: {
          max: configService.get('DB_EXTRA_MAX'),
          min: configService.get('DB_EXTRA_MIN'),
          idle: configService.get('DB_EXTRA_IDLE'),
        },
        synchronize: false,
        ssl:
          configService.get('DB_USE_SSL') === 'true'
            ? {
                rejectUnauthorized:
                  configService.get('DB_VERIFY_SSL') === 'true',
              }
            : false,
        subscribers:
          configService.get('LOG_SQL') === 'true' ? [QueryExecutionTime] : [],
        logger: new SQLLogger({
          logger: LoggerService.getInstance(),
          level: {
            query: configService.get('LOG_SQL') === 'true',
            error: true,
          },
        }),
      }),
    }),
  ],
})
export class DataBaseModule {}
