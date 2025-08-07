import { Module } from '@nestjs/common'
import { AsignacionService } from './service'
import { AsignacionRepository } from './repository'
import { TypeOrmModule } from '@nestjs/typeorm'
import { UsuarioCargo } from '../cargos/entity'
import { AsignacionController } from './controller'
import { GestorCorrespondencia } from '../gestores-correspondencia/entity'
import { Ventanilla } from '../ventanillas/entity'
import { UsuarioSecretario } from '../usuarios-internos/entity'
import { Organismo } from '../organismos/entity'
import { Regional } from '../regionales/entity'
import { Rol } from '../../../core/authorization/entity/rol.entity'
import { UsuarioRol } from '../../../core/authorization/entity/usuario-rol.entity'
import { ParticipanteDoc } from '../../correspondencia/documentos/entity'
import { ParticipanteHojaRuta } from '../../correspondencia/hojas-ruta/entity'
import { ParticipanteHojaRutaRepository } from '../../correspondencia/hojas-ruta/repository'

@Module({
  imports: [
    TypeOrmModule.forFeature([
      UsuarioCargo,
      GestorCorrespondencia,
      Ventanilla,
      UsuarioSecretario,
      Organismo,
      Regional,
      Rol,
      UsuarioRol,
      ParticipanteDoc,
      ParticipanteHojaRuta,
    ]),
  ],
  exports: [AsignacionService],
  controllers: [AsignacionController],
  providers: [
    AsignacionService,
    AsignacionRepository,
    ParticipanteHojaRutaRepository,
  ],
})
export class AsignacionesModule {}
