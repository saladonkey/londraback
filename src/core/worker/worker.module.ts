import { Module } from '@nestjs/common'
import { ConfigModule, ConfigService } from '@nestjs/config'
import { BullModule } from '@nestjs/bullmq'
import { WorkerService } from './worker.service'
import { CargosTareaCronModule } from '../../application/admin/cargos-tareas-cron/cargos-tarea-cron.module'
import { DestinatarioModule } from '../../application/admin/destinatarios/destinatario.module'
import { StorageModule } from '../../application/storage/storage.module'

@Module({
  imports: [
    ConfigModule,
    BullModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        connection: {
          host: String(configService.get('REDIS_URL')),
          port: Number(configService.get('REDIS_PORT')),
          password: String(configService.get('REDIS_PASS')),
          ...(configService.get('REDIS_USE_SSL') === 'true'
            ? {
                tls: {
                  rejectUnauthorized:
                    configService.get('REDIS_VERIFY_SSL') === 'true',
                  servername: String(configService.get('REDIS_URL')),
                },
              }
            : {}),
        },
      }),
    }),
    CargosTareaCronModule,
    DestinatarioModule,
    StorageModule,
  ],
  providers: [WorkerService],
  exports: [WorkerService],
})
export class WorkerModule {}
