import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { PermisoDerivacion } from './entity'
import { PermisoDerivacionController } from './controller'
import {
  PermisoDerivacionService,
  PermisosInicialesVentanillaFisicaService,
} from './service'
import { PermisoDerivacionRepository } from './repository'
import { RegionalRepository } from '../regionales/repository'
import { EntidadRepository } from '../entidades/repository'
import { VentanillaRepository } from '../ventanillas/repository'
import { OrganismoRepository } from '../organismos/repository'
import { VentanillaModule } from '../ventanillas/ventanilla.module'
import { GestorCorrespondenciaModule } from '../gestores-correspondencia/gestor-correspondencia.module'
import { CargoModule } from '../cargos/cargo.module'
import { OrganismoModule } from '../organismos/organismo.module'
import { GestorCorrespondenciaRepository } from '../gestores-correspondencia/repository'
import { PermisosConfiguracionesService } from './service'

@Module({
  imports: [
    TypeOrmModule.forFeature([PermisoDerivacion]),
    OrganismoModule,
    CargoModule,
    VentanillaModule,
    GestorCorrespondenciaModule,
  ],
  exports: [PermisosConfiguracionesService],
  controllers: [PermisoDerivacionController],
  providers: [
    PermisoDerivacionService,
    PermisosInicialesVentanillaFisicaService,
    PermisosConfiguracionesService,
    PermisoDerivacionRepository,

    // TODO - cambiar por servicios
    OrganismoRepository,
    RegionalRepository,
    EntidadRepository,
    VentanillaRepository,
    GestorCorrespondenciaRepository,
  ],
})
export class PermisoDerivacionModule {}
