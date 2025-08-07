import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { CargoModule } from './cargos/cargo.module'
import { EntidadModule } from './entidades/entidad.module'
import { GestorCorrespondenciaModule } from './gestores-correspondencia/gestor-correspondencia.module'
import { DestinatarioModule } from './destinatarios/destinatario.module'
import { PermisoDerivacionModule } from './permisos-derivacion/permiso-derivacion.module'
import { RegionalModule } from './regionales/regional.module'
import { PlantillaModule } from './plantillas/plantilla.module'
import { OrganismoModule } from './organismos/organismo.module'
import { UsuarioInternoModule } from './usuarios-internos/usuario-interno.module'
import { VentanillaModule } from './ventanillas/ventanilla.module'
import { CiudadanoEntidadModule } from './ciudadano-entidad/ciudadano-entidad.module'
import { TransferenciaModule } from './transferencias/transferencias.module'
import { AsignacionesModule } from './asignaciones/asignaciones.module'
import { PermisoDocumentosModule } from './permisos-documentos/permiso-documentos.module'
import { CargosTareaCronModule } from './cargos-tareas-cron/cargos-tarea-cron.module'

@Module({
  imports: [
    ConfigModule,
    CargoModule,
    EntidadModule,
    PermisoDerivacionModule,
    RegionalModule,
    PlantillaModule,
    OrganismoModule,
    UsuarioInternoModule,
    VentanillaModule,
    GestorCorrespondenciaModule,
    DestinatarioModule,
    CiudadanoEntidadModule,
    TransferenciaModule,
    AsignacionesModule,
    PermisoDocumentosModule,
    CargosTareaCronModule,
  ],
  exports: [
    CargoModule,
    EntidadModule,
    PermisoDerivacionModule,
    RegionalModule,
    PlantillaModule,
    OrganismoModule,
    UsuarioInternoModule,
    VentanillaModule,
    GestorCorrespondenciaModule,
    DestinatarioModule,
    TransferenciaModule,
    PermisoDocumentosModule,
    CargosTareaCronModule,
  ],
  controllers: [],
})
export class AdminModule {}
