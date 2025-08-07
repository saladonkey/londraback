import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { ParametroModule } from '../parametricas/parametro.module'
import { UsuarioModule } from '../../core/usuario/usuario.module'
import { ClasificacionController, ClasificacionService } from './clasificacion'
import { ReferenciaController, ReferenciaService } from './referencia'
import {
  FlujoAprobacionController,
  FlujoAprobacionService,
  VerificarUsuarioCargoService,
} from './flujo-aprobacion'
import {
  DatoDocumentoRepository,
  DocumentoRepository,
} from '../correspondencia/documentos/repository'
import { PermisoDerivacionModule } from '../admin/permisos-derivacion/permiso-derivacion.module'
import { PermisoDerivacionRepository } from '../admin/permisos-derivacion/repository'
import { DerivacionAutomaticaController } from './derivacion-automatica/derivacion-automatica.controller'
import { DerivacionAutomaticaService } from './derivacion-automatica/derivacion-automatica.service'
import { CargoModule } from '../admin/cargos/cargo.module'
import { ListaContactosController } from './lista-contactos/lista-contactos.controller'
import { DestinatarioModule } from '../admin/destinatarios/destinatario.module'
import { ListaContactosService } from './lista-contactos/lista-contactos.service'
import { AnulacionDocumentosController } from './anulacion-documento/anulacion-documentos.controller'
import { AnulacionDocumentoService } from './anulacion-documento/anulacion-documento.service'
import { DocumentoMasivoService } from './documento-masivo/documento-masivo.service'
import { UsuarioInternoModule } from '../admin/usuarios-internos/usuario-interno.module'
import {
  HojaRutaRepository,
  ParticipanteHojaRutaRepository,
} from '../correspondencia/hojas-ruta/repository'
import { RespuestaCiudadanoController } from './respuesta-ciudadano/respuesta-ciudadano.controller'
import { RespuestaCiudadanoService } from './respuesta-ciudadano/respuesta-ciudadano.service'
import { RespuestaSolicitudRepository } from '../correspondencia/hojas-ruta/repository/respuesta-solicitud.repository'
import { OrganismoModule } from '../admin/organismos/organismo.module'
import { ArchivoAdjuntoService } from './archivo-adjunto/archivo-adjunto.service'
import { GestorCorrespondenciaRepository } from '../admin/gestores-correspondencia/repository'
import { VentanillaRepository } from '../admin/ventanillas/repository'
import { CompCiteService } from './cite/service/comp-cite.service'
import { TextoHtmlService } from './texto-html/texto-html.service'
import { FormInputFechaService } from './form-input-fecha/form-input-fecha.service'
import { FormInputListaService } from './form-input-lista/form-input-lista.service'
import { FormInputOpcionesService } from './form-input-opciones/form-input-opciones.service'
import { FormInputTextoService } from './form-input-texto/form-input-texto.service'
import {
  ReferenciaExternaController,
  ReferenciaExternaService,
} from './referencia-externa'
import { ExternalServicesModule } from '../../core/external-services/external.module'
import { ContenidoHtmlService } from './contenido-html/contenido-html.service'

@Module({
  imports: [
    ConfigModule,
    ParametroModule,
    UsuarioModule,
    PermisoDerivacionModule,
    CargoModule,
    DestinatarioModule,
    UsuarioInternoModule,
    OrganismoModule,
    ExternalServicesModule,
  ],
  exports: [
    FlujoAprobacionService,
    DocumentoMasivoService,
    RespuestaCiudadanoService,
    DerivacionAutomaticaService,
    VerificarUsuarioCargoService,
    ArchivoAdjuntoService,
    ClasificacionService,
    CompCiteService,
    TextoHtmlService,
    FormInputFechaService,
    FormInputListaService,
    FormInputOpcionesService,
    FormInputTextoService,
    ContenidoHtmlService,
  ],
  controllers: [
    ClasificacionController,
    ReferenciaController,
    ReferenciaExternaController,
    FlujoAprobacionController,
    DerivacionAutomaticaController,
    ListaContactosController,
    AnulacionDocumentosController,
    RespuestaCiudadanoController,
  ],
  providers: [
    ClasificacionService,
    ReferenciaService,
    ReferenciaExternaService,
    FlujoAprobacionService,
    VerificarUsuarioCargoService,
    DerivacionAutomaticaService,
    ListaContactosService,
    AnulacionDocumentoService,
    DocumentoMasivoService,
    RespuestaCiudadanoService,
    ArchivoAdjuntoService,
    CompCiteService,
    TextoHtmlService,
    FormInputFechaService,
    FormInputListaService,
    FormInputOpcionesService,
    FormInputTextoService,
    ContenidoHtmlService,
    //OTROS MÓDULOS
    HojaRutaRepository,
    DocumentoRepository,
    PermisoDerivacionRepository,
    RespuestaSolicitudRepository,
    ParticipanteHojaRutaRepository,
    DatoDocumentoRepository,
    GestorCorrespondenciaRepository,
    VentanillaRepository,
  ],
})
export class ComponenteModule {}
