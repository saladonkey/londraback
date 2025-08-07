import { Module, forwardRef } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import {
  ArchivoAdjunto,
  ArchivoGenerado,
  DatoDocumento,
  Documento,
  ParticipanteDoc,
  PlantillaDocumento,
  HistoricoArchivoGenerado,
  HistoricoArchivoAdjunto,
  ReferenciaDocExterno,
  SolicitudesExternasEntrada,
} from './entity'
import {
  DocumentoService,
  ReferenciaDocExternoService,
  SolicitudExternaEntradaService,
} from './service'
import {
  ArchivoAdjuntoRepository,
  ArchivoGeneradoRepository,
  DatoDocumentoRepository,
  DocumentoRepository,
  ParticipanteDocRepository,
  ReferenciaDocExternoRepository,
  ReferenciaDocRepository,
} from './repository'
import { PlantillaModule } from '../../admin/plantillas/plantilla.module'
import { GestorCiteModulo } from '../gestor-cites/gestor-cite.module'
import { UsuarioInternoModule } from '../../admin/usuarios-internos/usuario-interno.module'
import { PlantillaDocumentoRepository } from './repository/plantilla-documento.repository'
import { ComponentesDocumentoService } from './service'
import { AprobacionFirmaModulo } from '../aprobaciones-firmas/aprobacion-firma.module'
import { UsuarioModule } from '../../../core/usuario/usuario.module'
import { FirmaDocumentoService } from './service'
import { FirmaDigitalModule } from '../../../core/external-services/firma-digital/firma-digital.module'
import { DestinatarioModule } from '../../admin/destinatarios/destinatario.module'
import { ComponenteModule } from '../../componentes/componente.module'
import { ExternalServicesModule } from '../../../core/external-services/external.module'
import { SolicitudesExternasSalida } from './entity/solicitudes-externas-salida.entity'
import { SolicitudesExternasSalidaRepository } from './repository/solicitudes-externas-salida.repository'
import { SolicitudesExternasEntradaRepository } from './repository/solicitudes-externas-entrada.repository'
import { SolicitudExternaSalienteService } from './service/solicitud-extern-saliente.service'

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ArchivoAdjunto,
      ArchivoGenerado,
      DatoDocumento,
      Documento,
      ParticipanteDoc,
      PlantillaDocumento,
      HistoricoArchivoGenerado,
      HistoricoArchivoAdjunto,
      ReferenciaDocExterno,
      SolicitudesExternasSalida,
      SolicitudesExternasEntrada,
    ]),
    PlantillaModule,
    GestorCiteModulo,
    UsuarioInternoModule,
    forwardRef(() => AprobacionFirmaModulo),
    UsuarioModule,
    FirmaDigitalModule,
    DestinatarioModule,
    ComponenteModule,
    ExternalServicesModule,
  ],
  exports: [
    DocumentoService,
    SolicitudExternaEntradaService,
    ReferenciaDocExternoService,
    ComponentesDocumentoService,
    FirmaDocumentoService,
    ArchivoGeneradoRepository,
    ArchivoAdjuntoRepository,
    DocumentoRepository,
    SolicitudExternaSalienteService,
  ],
  controllers: [],
  providers: [
    DocumentoService,
    SolicitudExternaEntradaService,
    ComponentesDocumentoService,
    DocumentoRepository,
    ArchivoAdjuntoRepository,
    ArchivoGeneradoRepository,
    DatoDocumentoRepository,
    ParticipanteDocRepository,
    ReferenciaDocRepository,
    PlantillaDocumentoRepository,
    FirmaDocumentoService,
    ReferenciaDocExternoRepository,
    ReferenciaDocExternoService,
    SolicitudesExternasSalidaRepository,
    SolicitudesExternasEntradaRepository,
    SolicitudExternaSalienteService,
  ],
})
export class DocumentoModule {}
