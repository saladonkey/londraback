import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { TypeOrmModule } from '@nestjs/typeorm'
import { PermisoDocumentos } from './entity'
import { PermisoDocumentosController } from './controller'
import { PermisoDocumentosService } from './service'
import { PermisoDocumentosRepository } from './repository'
import { RegionalRepository } from '../regionales/repository'
import { EntidadRepository } from '../entidades/repository'
import { VentanillaRepository } from '../ventanillas/repository'
import { OrganismoRepository } from '../organismos/repository'
import { VentanillaModule } from '../ventanillas/ventanilla.module'
import { GestorCorrespondenciaModule } from '../gestores-correspondencia/gestor-correspondencia.module'
import { CargoModule } from '../cargos/cargo.module'
import { OrganismoModule } from '../organismos/organismo.module'
import { GestorCorrespondenciaRepository } from '../gestores-correspondencia/repository'
import { UsuarioRepository } from '../../../core/usuario/repository/usuario.repository'
import { DocumentoRepository } from '../../correspondencia/documentos/repository'
import { DetallePermisoDocumentosRepository } from './repository/detalle-permiso-documentos.repository'
import { UsuarioModule } from '../../../core/usuario/usuario.module'

@Module({
  imports: [
    TypeOrmModule.forFeature([PermisoDocumentos]),
    ConfigModule,
    OrganismoModule,
    CargoModule,
    VentanillaModule,
    GestorCorrespondenciaModule,
    UsuarioModule,
  ],
  controllers: [PermisoDocumentosController],
  providers: [
    PermisoDocumentosService,
    PermisoDocumentosRepository,

    // TODO - cambiar por servicios
    OrganismoRepository,
    RegionalRepository,
    EntidadRepository,
    VentanillaRepository,
    GestorCorrespondenciaRepository,
    UsuarioRepository,
    DocumentoRepository,
    DetallePermisoDocumentosRepository,
  ],
})
export class PermisoDocumentosModule {}
