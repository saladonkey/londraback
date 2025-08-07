import path from 'path'
import { EJS_TEMPLATES_PATH } from '../../common/constants'

export enum EtiquetaComponente {
  cite = 'cite',
  titulo = 'titulo',
  clasificacion = 'clasificacion',
  asunto = 'asunto',
  referencia = 'referencia',
  flujoAprobacion = 'flujoAprobacion',
  flujoAprobacionInvisible = 'flujoAprobacionInvisible',
  derivacionAutomatica = 'derivacionAutomatica',
  contenidoHTML = 'contenidoHTML',
  documentoPrincipal = 'documentoPrincipal',
  archivoAdjunto = 'archivoAdjunto',
  conCopiaArchivo = 'conCopiaArchivo',
  saltoPagina = 'saltoPagina',
  piePagina = 'piePagina',
  textoHTML = 'textoHTML',
  listaContactos = 'listaContactos',
  anulacionDocumento = 'anulacionDocumento',
  documentoMasivo = 'documentoMasivo',
  respuestaCiudadano = 'respuestaCiudadano',
  formInputOpciones = 'formInputOpciones',
  formInputLista = 'formInputLista',
  formInputTexto = 'formInputTexto',
  formInputFecha = 'formInputFecha',
  referenciaExterna = 'referenciaExterna',
}

export enum ComponenteId {
  cite = '1',
  titulo = '2',
  clasificacion = '3',
  asunto = '4',
  referencia = '5',
  flujoAprobacion = '6',
  flujoAprobacionInvisible = '7',
  derivacionAutomatica = '8',
  contenidoHTML = '9',
  documentoPrincipal = '10',
  archivoAdjunto = '11',
  conCopiaArchivo = '12',
  saltoPagina = '13',
  piePagina = '14',
  textoHTML = '15',
  listaContactos = '16',
  anulacionDocumento = '17',
  documentoMasivo = '18',
  respuestaCiudadano = '19',
  formInputOpciones = '20',
  formInputLista = '21',
  formInputTexto = '22',
  formInputFecha = '23',
  referenciaExterna = '24',
}

export const RutaArchivosPlantilla = {
  cite: path.resolve(EJS_TEMPLATES_PATH, 'documento/cite/cite.ejs'),
  titulo: path.resolve(EJS_TEMPLATES_PATH, 'documento/titulo/titulo.ejs'),
  clasificacion: path.resolve(
    EJS_TEMPLATES_PATH,
    'documento/clasificacion/clasificacion.ejs'
  ),
  asunto: path.resolve(EJS_TEMPLATES_PATH, 'documento/asunto/asunto.ejs'),
  referencia: path.resolve(
    EJS_TEMPLATES_PATH,
    'documento/referencia/referencia.ejs'
  ),
  flujoAprobacion: path.resolve(
    EJS_TEMPLATES_PATH,
    'documento/flujo-aprobacion/flujo-aprobacion.ejs'
  ),
  // ESTE COMPONENTE NO SE MOSTRARA EN EL PDF
  flujoAprobacionInvisible: path.resolve(
    EJS_TEMPLATES_PATH,
    'documento/flujo-aprobacion-invisible/flujo-aprobacion-invisible.ejs'
  ),
  // ESTE COMPONENTE NO SE MOSTRARA EN EL PDF
  derivacionAutomatica: path.resolve(
    EJS_TEMPLATES_PATH,
    'documento/derivacion-automatica/derivacion-automatica.ejs'
  ),
  contenidoHTML: path.resolve(
    EJS_TEMPLATES_PATH,
    'documento/contenido-html/contenido-html.ejs'
  ),
  documentoPrincipal: path.resolve(
    EJS_TEMPLATES_PATH,
    'documento/documento-principal/documento-principal.ejs'
  ),
  archivoAdjunto: path.resolve(
    EJS_TEMPLATES_PATH,
    'documento/archivo-adjunto/archivo-adjunto.ejs'
  ),
  conCopiaArchivo: path.resolve(
    EJS_TEMPLATES_PATH,
    'documento/con-copia-archivo/con-copia-archivo.ejs'
  ),
  saltoPagina: path.resolve(
    EJS_TEMPLATES_PATH,
    'documento/salto-pagina/salto-pagina.ejs'
  ),
  piePagina: path.resolve(
    EJS_TEMPLATES_PATH,
    'documento/pie-pagina/pie-pagina.ejs'
  ),
  textoHTML: path.resolve(
    EJS_TEMPLATES_PATH,
    'documento/texto-html/texto-html.ejs'
  ),
  listaContactos: path.resolve(
    EJS_TEMPLATES_PATH,
    'documento/lista-contactos/lista-contactos.ejs'
  ),
  anulacionDocumento: path.resolve(
    EJS_TEMPLATES_PATH,
    'documento/anulacion-documento/anulacion-documento.ejs'
  ),
  documentoMasivo: path.resolve(
    EJS_TEMPLATES_PATH,
    'documento/documento-masivo/documento-masivo.ejs'
  ),
  respuestaCiudadano: path.resolve(
    EJS_TEMPLATES_PATH,
    'documento/respuesta-ciudadano/respuesta-ciudadano.ejs'
  ),
  formInputOpciones: path.resolve(
    EJS_TEMPLATES_PATH,
    'documento/form-input-opciones/form-input-opciones.ejs'
  ),
  formInputLista: path.resolve(
    EJS_TEMPLATES_PATH,
    'documento/form-input-lista/form-input-lista.ejs'
  ),
  formInputTexto: path.resolve(
    EJS_TEMPLATES_PATH,
    'documento/form-input-texto/form-input-texto.ejs'
  ),
  formInputFecha: path.resolve(
    EJS_TEMPLATES_PATH,
    'documento/form-input-fecha/form-input-fecha.ejs'
  ),
  referenciaExterna: path.resolve(
    EJS_TEMPLATES_PATH,
    'documento/referencia-externa/referencia-externa.ejs'
  ),
}

export const ComponentesQueNoSeMuestranEnPDF = [
  EtiquetaComponente.flujoAprobacionInvisible,
  EtiquetaComponente.derivacionAutomatica,
]

export const ComponentesNoMostrarCuandoElDocumentoTieneCite = [
  EtiquetaComponente.derivacionAutomatica,
]
