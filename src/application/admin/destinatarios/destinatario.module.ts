import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { TypeOrmModule } from '@nestjs/typeorm'
import { DestinatarioController } from './controller'
import { DestinatarioService } from './service'
import { Destinatario } from './entity'
import { AdminDestinatarioRepository } from './repository/admin-destinatario.repository'
import { NidoLondrasModule } from '../../../core/external-services/nido-londras/nido-londras.module'
import { BullModule } from '@nestjs/bullmq'
import { WorkersEnum } from '../../../common/constants'
import { EntidadModule } from '../entidades/entidad.module'

@Module({
  imports: [
    TypeOrmModule.forFeature([Destinatario]),
    ConfigModule,
    NidoLondrasModule,
    EntidadModule,
    BullModule.registerQueue({
      name: WorkersEnum.CRONJOB,
      defaultJobOptions: {
        removeOnComplete: true,
        removeOnFail: true,
      },
    }),
  ],
  exports: [DestinatarioService],
  controllers: [DestinatarioController],
  providers: [AdminDestinatarioRepository, DestinatarioService],
})
export class DestinatarioModule {}
