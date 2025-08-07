import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import {
  CargoService,
  TrayectoriaUsuarioCargoService,
  UsuarioCargoService,
} from './service'
import { UsuarioModule } from '../../../core/usuario/usuario.module'
import {
  CargoRepository,
  ConsultaCargoRepository,
  TrayectoriaUsuarioCargoRepository,
  UsuarioCargoRepository,
} from './repository'
import { TypeOrmModule } from '@nestjs/typeorm'
import { Cargo, TrayectoriaUsuarioCargo, UsuarioCargo } from './entity'
import { CargosController } from './controller'
import { EntidadRepository } from '../entidades/repository'
import { AsignacionesModule } from '../asignaciones/asignaciones.module'

@Module({
  imports: [
    TypeOrmModule.forFeature([Cargo, UsuarioCargo, TrayectoriaUsuarioCargo]),
    ConfigModule,
    UsuarioModule,
    AsignacionesModule,
  ],
  exports: [CargoService, UsuarioCargoService, TrayectoriaUsuarioCargoService],
  controllers: [CargosController],
  providers: [
    CargoService,
    UsuarioCargoService,
    TrayectoriaUsuarioCargoService,
    CargoRepository,
    UsuarioCargoRepository,
    ConsultaCargoRepository,
    TrayectoriaUsuarioCargoRepository,
    EntidadRepository,
  ],
})
export class CargoModule {}
