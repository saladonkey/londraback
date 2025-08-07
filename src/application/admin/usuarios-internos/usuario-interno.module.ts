import { Module, forwardRef } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { TypeOrmModule } from '@nestjs/typeorm'
import { UsuarioGestorCorrespondencia, UsuarioVentanilla } from './entity'
import { UsuarioRepository } from '../../../core/usuario/repository/usuario.repository'
import { UsuarioModule } from '../../../core/usuario/usuario.module'
import { AuthorizationModule } from '../../../core/authorization/authorization.module'
import {
  UsuarioGestorCorrespondenciaRepository,
  UsuarioVentanillaRepository,
} from './repository'
import { UsuarioSecretario } from './entity'
import { UsuarioSecretarioRepository } from './repository/usuario-secretario.repository'
import { MensajeriaModule } from '../../../core/external-services/mensajeria/mensajeria.module'
import { CargoModule } from '../cargos/cargo.module'
import { OrganismoModule } from '../organismos/organismo.module'
import { GestorCorrespondenciaModule } from '../gestores-correspondencia/gestor-correspondencia.module'
import { ConsultaUsuarioInternoService, UsuarioInternoService } from './service'
import { UsuarioInternoController } from './controller'
import { VentanillaModule } from '../ventanillas/ventanilla.module'
import { AsignacionesModule } from '../asignaciones/asignaciones.module'
import { EntidadModule } from '../entidades/entidad.module'
import { IopModule } from '../../../core/external-services/iop/iop.module'

@Module({
  imports: [
    TypeOrmModule.forFeature([
      UsuarioGestorCorrespondencia,
      UsuarioVentanilla,
      UsuarioSecretario,
    ]),
    MensajeriaModule,
    ConfigModule,
    UsuarioModule,
    AuthorizationModule,
    CargoModule,
    IopModule,
    OrganismoModule,
    VentanillaModule,
    GestorCorrespondenciaModule,
    AsignacionesModule,
    forwardRef(() => EntidadModule),
  ],
  exports: [UsuarioInternoService, ConsultaUsuarioInternoService],
  controllers: [UsuarioInternoController],
  providers: [
    UsuarioInternoService,
    ConsultaUsuarioInternoService,
    UsuarioRepository,
    UsuarioGestorCorrespondenciaRepository,
    UsuarioVentanillaRepository,
    UsuarioSecretarioRepository,
  ],
})
export class UsuarioInternoModule {}
