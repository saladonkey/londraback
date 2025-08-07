import { Module, forwardRef } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { TypeOrmModule } from '@nestjs/typeorm'
import { Entidad } from './entity'
import { EntidadController } from './controller'
import { EntidadService } from './service'
import { EntidadRepository } from './repository'
import { ExternalServicesModule } from '../../../core/external-services/external.module'
import { AuthorizationModule } from '../../../core/authorization/authorization.module'
import { OrganismoModule } from '../organismos/organismo.module'
import { UsuarioInternoModule } from '../usuarios-internos/usuario-interno.module'
import { GestorCorrespondenciaModule } from '../gestores-correspondencia/gestor-correspondencia.module'
import { RegionalModule } from '../regionales/regional.module'
import { VentanillaModule } from '../ventanillas/ventanilla.module'
import { HojaRutaRepository } from '../../correspondencia/hojas-ruta/repository'
import { DocumentoRepository } from '../../correspondencia/documentos/repository'

@Module({
  imports: [
    TypeOrmModule.forFeature([Entidad]),
    ConfigModule,
    OrganismoModule,
    AuthorizationModule,
    forwardRef(() => UsuarioInternoModule),
    ExternalServicesModule,
    GestorCorrespondenciaModule,
    RegionalModule,
    forwardRef(() => VentanillaModule),
  ],
  exports: [EntidadService],
  controllers: [EntidadController],
  providers: [
    EntidadService,
    EntidadRepository,
    HojaRutaRepository,
    DocumentoRepository,
  ],
})
export class EntidadModule {}
