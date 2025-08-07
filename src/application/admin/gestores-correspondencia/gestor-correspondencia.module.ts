import { Module } from '@nestjs/common'
import { GestorCorrespondenciaService } from './service'
import { GestorCorrespondenciaController } from './controller'
import { GestorCorrespondenciaRepository } from './repository'
import { TypeOrmModule } from '@nestjs/typeorm'
import { GestorCorrespondencia } from './entity'
import { ParticipanteHojaRutaRepository } from '../../correspondencia/hojas-ruta/repository'

@Module({
  imports: [TypeOrmModule.forFeature([GestorCorrespondencia])],
  exports: [GestorCorrespondenciaService],
  controllers: [GestorCorrespondenciaController],
  providers: [
    GestorCorrespondenciaService,
    GestorCorrespondenciaRepository,
    ParticipanteHojaRutaRepository,
  ],
})
export class GestorCorrespondenciaModule {}
