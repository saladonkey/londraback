import { Module } from '@nestjs/common'
import { ApiExternoNidoLondrasController } from './controller'
import { ApiExternoNidoLondrasService } from './service'
import { ApiExternoNidoLondrasRepository } from './repository'
import { SolicitudCiudadanoModule } from '../correspondencia/solicitudes-ciudadano/solicitud-ciudadano.module'
import { VentanillaModule } from '../admin/ventanillas/ventanilla.module'
import { NidoLondrasModule } from '../../core/external-services/nido-londras/nido-londras.module'
import { EntidadModule } from '../admin/entidades/entidad.module'
import { CargoModule } from '../admin/cargos/cargo.module'
import { BandejaDocumentoModule } from '../correspondencia/bandeja-documentos/bandeja-documento.module'
import { CiudadanoEntidadModule } from '../admin/ciudadano-entidad/ciudadano-entidad.module'
import { PermisoDerivacionModule } from '../admin/permisos-derivacion/permiso-derivacion.module'
import { DocumentoModule } from '../correspondencia/documentos/documento.module'

@Module({
  imports: [
    SolicitudCiudadanoModule,
    VentanillaModule,
    NidoLondrasModule,
    EntidadModule,
    CargoModule,
    BandejaDocumentoModule,
    CiudadanoEntidadModule,
    DocumentoModule,
    PermisoDerivacionModule,
    DocumentoModule,
  ],
  exports: [],
  controllers: [ApiExternoNidoLondrasController],
  providers: [ApiExternoNidoLondrasService, ApiExternoNidoLondrasRepository],
})
export class ApiExternoNidoLondrasModule {}
