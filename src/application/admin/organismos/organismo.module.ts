import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { TypeOrmModule } from '@nestjs/typeorm'
import { OrganismoController } from './controller'
import { OrganismoService, ComisionUsuarioService } from './service'
import {
  ComisionUsuarioRepository,
  TrayectoriaComisionUsuarioRepository,
  OrganismoRegionalRepository,
  OrganismoRepository,
} from './repository'
import { RegionalModule } from '../regionales/regional.module'
import { VentanillaModule } from '../ventanillas/ventanilla.module'
import { AsignacionesModule } from '../asignaciones/asignaciones.module'
import {
  ComisionUsuario,
  TrayectoriaComisionUsuario,
  Organismo,
  OrganismoRegional,
} from './entity'
import { HojaRutaRepository } from '../../correspondencia/hojas-ruta/repository'
import { DocumentoRepository } from '../../correspondencia/documentos/repository'
@Module({
  imports: [
    TypeOrmModule.forFeature([
      ComisionUsuario,
      TrayectoriaComisionUsuario,
      OrganismoRegional,
      Organismo,
    ]),
    ConfigModule,
    RegionalModule,
    VentanillaModule,
    AsignacionesModule,
  ],
  exports: [OrganismoService, ComisionUsuarioService],
  controllers: [OrganismoController],
  providers: [
    OrganismoService,
    ComisionUsuarioService,
    OrganismoRepository,
    OrganismoRegionalRepository,
    ComisionUsuarioRepository,
    TrayectoriaComisionUsuarioRepository,
    // OTROS MÓDULOS
    HojaRutaRepository,
    DocumentoRepository,
  ],
})
export class OrganismoModule {}
