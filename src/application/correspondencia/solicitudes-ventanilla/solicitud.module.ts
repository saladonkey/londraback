import { Module } from '@nestjs/common'
import { SolicitudController } from './controller'
import { SolicitudService } from './service'
import { DocumentoModule } from '../documentos/documento.module'
import { HojaRutaModule } from '../hojas-ruta/hoja-ruta.module'
import { DerivacionModulo } from '../derivaciones/derivacion.module'
import { SolicitudCiudadanoModule } from '../solicitudes-ciudadano/solicitud-ciudadano.module'
import { EntidadModule } from '../../admin/entidades/entidad.module'
import { GestorCiteModulo } from '../gestor-cites/gestor-cite.module'
import { PlantillaModule } from '../../admin/plantillas/plantilla.module'
import { ConsultaParametroService } from '../../parametricas/service/consulta'
import { ConsultaParametroRepository } from '../../parametricas/repository/consulta'
import { AprobacionFirmaModulo } from '../aprobaciones-firmas/aprobacion-firma.module'
import { UsuarioInternoModule } from '../../admin/usuarios-internos/usuario-interno.module'
import { ConfigModule } from '@nestjs/config'
import { MensajeriaModule } from '../../../core/external-services/mensajeria/mensajeria.module'
import { RevisionDocModule } from '../revisiones-doc/revision-doc.module'
import { ComponenteModule } from '../../componentes/componente.module'

@Module({
  imports: [
    HojaRutaModule,
    DocumentoModule,
    DerivacionModulo,
    SolicitudCiudadanoModule,
    EntidadModule,
    GestorCiteModulo,
    PlantillaModule,
    UsuarioInternoModule,
    AprobacionFirmaModulo,
    ConfigModule,
    RevisionDocModule,
    ComponenteModule,
    MensajeriaModule,
  ],
  exports: [SolicitudService],
  controllers: [SolicitudController],
  providers: [
    SolicitudService,
    ConsultaParametroService,
    ConsultaParametroRepository,
  ],
})
export class SolicitudModule {}
