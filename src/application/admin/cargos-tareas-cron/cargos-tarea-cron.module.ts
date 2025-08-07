import { Module } from '@nestjs/common'
import { CargoModule } from '../cargos/cargo.module'
import { TransferenciaModule } from '../transferencias/transferencias.module'
import { BullModule } from '@nestjs/bullmq'
import { WorkersEnum } from '../../../common/constants'
import { CargosTareaCronService } from './service/cargos-tarea-cron.service'
import { UsuarioCargoRepository } from '../cargos/repository'
import { OrganismoModule } from '../organismos/organismo.module'

@Module({
  imports: [
    CargoModule,
    TransferenciaModule,
    OrganismoModule,
    BullModule.registerQueue({
      name: WorkersEnum.CRONJOB,
      defaultJobOptions: {
        removeOnComplete: true,
        removeOnFail: true,
      },
    }),
  ],
  exports: [CargosTareaCronService],
  controllers: [],
  providers: [CargosTareaCronService, UsuarioCargoRepository],
})
export class CargosTareaCronModule {}
