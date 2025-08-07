import { Module } from '@nestjs/common'
import { DocumentoModule } from './documentos/documento.module'
import { HojaRutaModule } from './hojas-ruta/hoja-ruta.module'
import { VerificacionDocumentoModule } from './verificacion-documentos/verificacion-documento.module'
import { SolicitudModule } from './solicitudes-ventanilla/solicitud.module'
import { SolicitudCiudadanoModule } from './solicitudes-ciudadano/solicitud-ciudadano.module'
import { BandejaHojaRutaModule } from './bandeja-hojas-ruta/bandeja-hoja-ruta.module'
import { BandejaDocumentoModule } from './bandeja-documentos/bandeja-documento.module'
import { RevisionDocModule } from './revisiones-doc/revision-doc.module'
import { EtiquetasModule } from './etiquetas/etiquetas.module'
import { SeguimientoModule } from './seguimiento/seguimiento.module'
import { DemoPDFModule } from './demo-pdf/demo-pdf.module'

@Module({
  imports: [
    DocumentoModule,
    HojaRutaModule,
    BandejaHojaRutaModule,
    SolicitudModule,
    SolicitudCiudadanoModule,
    VerificacionDocumentoModule,
    BandejaDocumentoModule,
    RevisionDocModule,
    EtiquetasModule,
    SeguimientoModule,
    DemoPDFModule,
  ],
})
export class CorrespondenciaModule {}
