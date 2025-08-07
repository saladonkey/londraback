import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { UsuarioService } from './service/usuario.service'
import { UsuarioController } from './controller/usuario.controller'
import { MensajeriaModule } from '../external-services/mensajeria/mensajeria.module'
import { ConfigModule } from '@nestjs/config'
import { AuthorizationModule } from '../authorization/authorization.module'
import { IopModule } from '../external-services/iop/iop.module'
import { RolRepository } from '../authorization/repository/rol.repository'
import { UsuarioRepository } from './repository/usuario.repository'
import { PersonaRepository } from './repository/persona.repository'
import { UsuarioRolRepository } from '../authorization/repository/usuario-rol.repository'
import { Usuario } from './entity/usuario.entity'
import { Persona } from './entity/persona.entity'
import { UsuarioRol } from '../authorization/entity/usuario-rol.entity'
import { Rol } from '../authorization/entity/rol.entity'
import { CiudadaniaModule } from '../external-services/ciudadania/ciudadania.module'
import { EntidadInfoRepository } from './repository/entidad-info.repository'
import { UsuarioExtendidoService } from './service/usuarioExtendido.service'
import { UsuarioExtendidoRepository } from './repository/usuarioExtendidio.repository'
import { CiudadanoEntidadModule } from '../../application/admin/ciudadano-entidad/ciudadano-entidad.module'
import { VerificaAccesoRepository } from './repository/verifica-acceso.repository'
import { UsuarioTransferenciaRepository } from './repository/usuario-transferencia.repository'
import { UsuarioCargoRepository } from '../../application/admin/cargos/repository'

@Module({
  providers: [
    UsuarioService,
    UsuarioExtendidoService,
    UsuarioRepository,
    UsuarioExtendidoRepository,
    VerificaAccesoRepository,
    PersonaRepository,
    UsuarioRolRepository,
    RolRepository,
    EntidadInfoRepository,
    UsuarioTransferenciaRepository,
    UsuarioCargoRepository,
  ],
  exports: [UsuarioService, UsuarioExtendidoService],
  imports: [
    TypeOrmModule.forFeature([Usuario, Persona, UsuarioRol, Rol]),
    MensajeriaModule,
    IopModule,
    ConfigModule,
    AuthorizationModule,
    CiudadaniaModule,
    CiudadanoEntidadModule,
  ],
  controllers: [UsuarioController],
})
export class UsuarioModule {}
