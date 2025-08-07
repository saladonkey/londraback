import { Module } from '@nestjs/common'
import { EtiquetasController } from './controller'
import { TypeOrmModule } from '@nestjs/typeorm'
import { Etiqueta, EtiquetaParticipanteHR } from './entity'
import { EtiquetasService } from './service'
import {
  EtiquetaParticipanteHRRepository,
  EtiquetaRepository,
} from './repository'

@Module({
  imports: [TypeOrmModule.forFeature([EtiquetaParticipanteHR, Etiqueta])],
  exports: [EtiquetasService],
  controllers: [EtiquetasController],
  providers: [
    EtiquetasService,
    EtiquetaRepository,
    EtiquetaParticipanteHRRepository,
  ],
})
export class EtiquetasModule {}
