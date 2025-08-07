import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common'
import { BaseController } from '../../../../common/base'
import { JwtAuthGuard } from '../../../../core/authentication/guards/jwt-auth.guard'
import { CasbinGuard } from '../../../../core/authorization/guards/casbin.guard'
import { DocumentoService } from '../../documentos/service'
import {
  BandejaDocumentoService,
  FlujoAsociacionDocumentoService,
  FlujoDocumentoExternoService,
} from '../service'
import { ApiBearerAuth, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger'
import { ApiDocSuccess } from '../../../../common/decorators/apidoc.decorator'
import path from 'path'
import {
  PUBLIC_PATH,
  STORAGE_NFS_PATH_ADJUNTOS,
  STORAGE_NFS_PATH_DOCUMENTOS,
} from '../../../../common/constants'
import { Request, Response } from 'express'
import {
  ActualizarDatosDocumentoDto,
  AsociarDocumentoHojaRutaExistenteDto,
  AsociarDocumentoNuevaHojaRutaDto,
  EnviarDocumentoDto,
  FiltroDatosPlantillaDto,
  FiltroDocumentoRepositorioDto,
  FiltroDocumentosPendientesAprobacionDto,
  FiltroTablaDocumentosAccesosDto,
  FiltroTablaDocumentosRepositorioDto,
  ObservacionDocumentoDto,
  TipoParticipanteDto,
} from '../dto'
import { DocumentoDatosPlantilla } from '../dto'
import { ParamIdDto } from '../../../../common/dto/params-id.dto'
import { IdDocumentosDto, RegistroLoteFirmaDto } from '../dto/firma-digital.dto'
import { FlujoDocumentoService } from '../service/flujo-documento.service'
import { FirmaDocumentoService } from '../../documentos/service'
import { ParamValidezLegal } from '../../../../common/constants/parametro.enum'
import { FiltroDocumentosHojaRutaDto } from '../dto'
import { ArchivoGeneradoAdjuntosAprobacionInfo } from '../../aprobaciones-firmas/dto/detalle-archivo-aprobacion.dto'
import { Messages } from '../../../../common/constants/response-messages'
import { FiltroMisDocumentosDto } from '../../documentos/dto'
import { GuardarEnviarDocumentoDto } from '../dto/enviar-documento.dto'
import { DocumentosStorageService } from '../service/documentos-storage.service'
import {
  OmitirLogBitacora,
  SetRequestTimeout,
} from '../../../../common/interceptors'
import { EnviarDocumentoExternoDto } from '../dto'
import { PdfService } from 'src/common/lib/pdf.service'

@Controller('documentos')
@UseGuards(JwtAuthGuard, CasbinGuard)
export class BandejaDocumentoController extends BaseController {
  constructor(
    private documentoServicio: DocumentoService,
    private bandejaDocumentoServicio: BandejaDocumentoService,
    private flujoDocumentoServicio: FlujoDocumentoService,
    private firmaDocumentoService: FirmaDocumentoService,
    private flujoAsociacionDocumentoService: FlujoAsociacionDocumentoService,
    private documentosStorageServicio: DocumentosStorageService,
    private flujoDocumentoExternoServicio: FlujoDocumentoExternoService
  ) {
    super()
  }

  @ApiOperation({ summary: 'API para listar documentos repositorio' })
  @ApiBearerAuth()
  @ApiTags('Documentos')
  @Get('repositorio')
  async listarDocumentosRepositorio(
    @Req() req: Request,
    @Query() filtro: FiltroTablaDocumentosRepositorioDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const resultado =
      await this.bandejaDocumentoServicio.listarDocumentosRepositorio(
        filtro,
        this.getParticipante(req),
        usuarioAuditoria
      )
    return this.successListRows(resultado)
  }

  @ApiOperation({ summary: 'API para listar documentos con acceso permitido' })
  @ApiBearerAuth()
  @ApiTags('Documentos')
  @Get('/accesos')
  async listarDocumentosAccesoDocs(
    @Req() req: Request,
    @Query() filtro: FiltroTablaDocumentosAccesosDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const resultado =
      await this.bandejaDocumentoServicio.listarDocumentosAccesoPermisos(
        filtro,
        this.getParticipante(req),
        usuarioAuditoria
      )
    return this.successListRows(resultado)
  }

  @ApiOperation({ summary: 'API para obtener mis documentos' })
  @ApiBearerAuth()
  @ApiTags('Documentos')
  @Get('/mis-documentos')
  async listarMisDocumentos(
    @Req() req: Request,
    @Query() filtro: FiltroMisDocumentosDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const resultado = await this.bandejaDocumentoServicio.obtenerMisDocumentos(
      filtro,
      this.getParticipante(req),
      usuarioAuditoria
    )
    return this.successListRows(resultado)
  }

  @ApiOperation({ summary: 'API para listar documentos por plantilla' })
  @ApiBearerAuth()
  @ApiTags('Documentos')
  @Get('/lista-administrador')
  async listarDocumentos(@Query() filtro: FiltroDocumentoRepositorioDto) {
    const resultado =
      await this.documentoServicio.listarDocumentosPorPlantilla(filtro)
    return this.successListRows(resultado)
  }

  @ApiOperation({
    summary: 'API para listar los ids de los documentos por plantilla',
  })
  @ApiBearerAuth()
  @ApiTags('Documentos')
  @Get('/lista-ids-administrador')
  async listarIdsDocumentos(@Query() filtro: FiltroDocumentoRepositorioDto) {
    const resultado =
      await this.documentoServicio.listarIdsDocumentosPorPlantilla(filtro)
    return this.success(resultado)
  }

  @ApiOperation({ summary: 'API para listar documentos pendientes de firma' })
  @ApiBearerAuth()
  @ApiTags('Documentos')
  @Get('repositorio/pendientes-aprobacion')
  async listarPendientesAprobacion(
    @Req() req: Request,
    @Query() filtro: FiltroDocumentosPendientesAprobacionDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const rolAuditoria = this.getRol(req)
    const resultado =
      await this.bandejaDocumentoServicio.listarDocumentosPendientesFirma(
        filtro,
        ParamValidezLegal.CIUDADANIA_DIGITAL,
        this.getParticipante(req),
        rolAuditoria,
        usuarioAuditoria
      )
    return this.successListRows(resultado)
  }

  @ApiOperation({
    summary: 'API para obtener archivos con estado de aprobación por documento',
  })
  @ApiBearerAuth()
  @ApiTags('Documentos')
  @Get('archivos-aprobacion/:id')
  async listarEstadoAprobacionArchivos(
    @Req() req: Request,
    @Param() param: ParamIdDto
  ) {
    const { id: idDocumento } = param

    const usuarioAuditoria = this.getUser(req)

    const resultado: ArchivoGeneradoAdjuntosAprobacionInfo =
      await this.bandejaDocumentoServicio.obtenerArchivosConEstadosDeAprobacionPorIdDocumento(
        idDocumento,
        usuarioAuditoria
      )
    return this.success(resultado)
  }

  @ApiOperation({ summary: 'API para listar documentos pendientes de firma' })
  @ApiBearerAuth()
  @ApiTags('Documentos')
  @Get('repositorio/pendientes-firma')
  async listarPendientesFirma(
    @Req() req: Request,
    @Query() filtro: FiltroDocumentosPendientesAprobacionDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const rolAuditoria = this.getRol(req)
    const resultado =
      await this.bandejaDocumentoServicio.listarDocumentosPendientesFirma(
        filtro,
        ParamValidezLegal.FIRMA_DIGITAL,
        this.getParticipante(req),
        rolAuditoria,
        usuarioAuditoria
      )
    return this.successListRows(resultado)
  }

  @ApiOperation({ summary: 'API para listar plantillas activas' })
  @ApiBearerAuth()
  @ApiTags('Documentos')
  @Get('/lista-plantillas')
  async listarPlantillasActivas() {
    const resultado =
      await this.bandejaDocumentoServicio.listarPlantillasActivas()
    return this.successList(resultado)
  }

  @ApiOperation({ summary: 'API para buscar documento por cite' })
  @ApiBearerAuth()
  @ApiTags('Documentos')
  @Get('/verifica-cite')
  async verificarCite(@Query('cite') cite: string) {
    const resultado =
      await this.bandejaDocumentoServicio.buscarDocumentoPorCite(cite)
    return this.success(resultado)
  }

  @ApiOperation({ summary: 'API para obtener documentos por hojas de ruta' })
  @ApiBearerAuth()
  @ApiTags('Documentos')
  @Get('hoja-ruta/:id')
  async obtenerDocumentosPorHojasRuta(
    @Req() req: Request,
    @Query() paginacionQueryDto: FiltroDocumentosHojaRutaDto,
    @Param() param: ParamIdDto
  ) {
    const { id: idHojaRuta } = param

    const usuarioAuditoria = this.getUser(req)
    const participante = this.getParticipante(req)
    const rolAuditoria = this.getRol(req)

    const resultado =
      await this.bandejaDocumentoServicio.obtenerDocumentosPorHojasRuta(
        paginacionQueryDto,
        idHojaRuta,
        participante,
        rolAuditoria,
        usuarioAuditoria
      )
    return this.successListRows(resultado)
  }

  @ApiOperation({
    summary: 'API para asociar un documento a nueva hoja de ruta',
  })
  @ApiBearerAuth()
  @ApiTags('Documentos')
  @Post('/asociar-nueva-hoja-ruta/:id')
  async asociarDocumentoANuevaHojaRuta(
    @Req() req: Request,
    @Param() param: ParamIdDto,
    @Body() datos: AsociarDocumentoNuevaHojaRutaDto
  ) {
    const { id: idDocumento } = param
    const usuarioAuditoria = this.getUser(req)
    const participante = this.getParticipante(req)

    const resultado =
      await this.flujoAsociacionDocumentoService.asociarDocumentoANuevaHojaRuta(
        idDocumento,
        datos,
        participante,
        usuarioAuditoria
      )
    return this.success(resultado)
  }

  @ApiOperation({
    summary:
      'API para solicitar asociación de un documento a otra hoja de ruta',
  })
  @ApiBearerAuth()
  @ApiTags('Documentos')
  @Post('asociar-otra-hoja-ruta/:id')
  async solicitarAsociacionDocumentoAOtraHojaRuta(
    @Req() req: Request,
    @Param() param: ParamIdDto,
    @Body() datos: AsociarDocumentoHojaRutaExistenteDto
  ) {
    const { id: idDocumento } = param
    const usuarioAuditoria = this.getUser(req)
    const participante = this.getParticipante(req)

    const resultado =
      await this.flujoAsociacionDocumentoService.solicitarAsociacionDocumentoAOtraHojaRuta(
        idDocumento,
        datos,
        participante,
        usuarioAuditoria
      )
    return this.success(resultado)
  }

  @OmitirLogBitacora()
  @ApiOperation({ summary: 'API para actualizar un documento' })
  @ApiBearerAuth()
  @ApiTags('Documentos')
  @Put('/:id')
  async actualizarDocumento(
    @Req() req: Request,
    @Param() param: ParamIdDto,
    @Body() datos: ActualizarDatosDocumentoDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const participante = this.getParticipante(req)
    const { id: idDocumento } = param
    const resultado = await this.bandejaDocumentoServicio.actualizarDocumento(
      idDocumento,
      datos,
      participante,
      usuarioAuditoria
    )
    return this.successUpdate(resultado, Messages.DOCUMENTO_UPDATE)
  }

  @ApiOperation({ summary: 'API para eliminar un documento' })
  @ApiBearerAuth()
  @ApiTags('Documentos')
  @Delete('/:id')
  async eliminarDocumento(
    @Param('id') idDocumento: string,
    @Body() datos: TipoParticipanteDto,
    @Req() req: Request
  ) {
    const usuarioAuditoria = this.getUser(req)
    const participante = this.getParticipante(req)

    const resultado = await this.bandejaDocumentoServicio.eliminarDocumento(
      idDocumento,
      datos,
      participante,
      usuarioAuditoria
    )
    return this.success(resultado)
  }

  @ApiOperation({ summary: 'API para obtener un pdf temporal' })
  @ApiBearerAuth()
  @ApiTags('Documentos')
  @Get('/:id/pdf-temporal')
  @SetRequestTimeout(PdfService.TIMEOUT_TO_CREATE_PDF_IN_SECONDS)
  async obtenerPdfTemporal(
    @Req() req: Request,
    @Param() param: ParamIdDto,
    @Query() datos: TipoParticipanteDto,
    @Res() res: Response
  ) {
    const { id: idDocumento } = param
    const usuarioAuditoria = this.getUser(req)
    const participante = this.getParticipante(req)

    const rutaArchivo = await this.documentosStorageServicio.obtenerPdfTemporal(
      idDocumento,
      datos,
      participante,
      usuarioAuditoria
    )

    return await this.successFile(res, rutaArchivo)
  }

  @ApiOperation({ summary: 'API para obtener un HTML temporal' })
  @ApiBearerAuth()
  @ApiTags('Documentos')
  @Get('/:id/html-temporal')
  async obtenerHtmlTemporal(
    @Req() req: Request,
    @Param() param: ParamIdDto,
    @Query() datos: TipoParticipanteDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const participante = this.getParticipante(req)

    const result = await this.documentosStorageServicio.obtenerHtmlTemporal(
      param.id,
      datos,
      participante,
      usuarioAuditoria
    )

    return this.success(result)
  }

  @ApiOperation({ summary: 'API para enviar un documento para su revisión' })
  @ApiBearerAuth()
  @ApiTags('Documentos')
  @Post('/:id/enviar')
  async enviarDocumentoParaRevision(
    @Req() req: Request,
    @Param('id') idDocumento: string,
    @Body() datos: EnviarDocumentoDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const participante = this.getParticipante(req)
    const resultado =
      await this.flujoDocumentoServicio.enviarDocumentoParaRevision(
        idDocumento,
        datos.realizarAccionComo,
        participante,
        usuarioAuditoria
      )
    return this.success(resultado)
  }

  @ApiOperation({
    summary: 'API para guardar y enviar un documento para su revisión',
  })
  @ApiBearerAuth()
  @ApiTags('Documentos')
  @Post('/:id/guardar-enviar')
  async guardarYEnviarDocumentoParaRevision(
    @Req() req: Request,
    @Param('id') idDocumento: string,
    @Body() datos: GuardarEnviarDocumentoDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const participante = this.getParticipante(req)
    const resultado =
      await this.bandejaDocumentoServicio.guardarYEnviarDocumentoParaRevision(
        idDocumento,
        datos,
        participante,
        usuarioAuditoria
      )
    return this.success(resultado)
  }

  @ApiOperation({ summary: 'API para aprobar un documento' })
  @ApiBearerAuth()
  @ApiTags('Documentos')
  @Post('/:id/aprobar')
  @SetRequestTimeout(PdfService.TIMEOUT_TO_CREATE_PDF_IN_SECONDS)
  async marcarVistoBueno(
    @Req() req: Request,
    @Param('id') idDocumento: string,
    @Body() datos: EnviarDocumentoDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const participante = this.getParticipante(req)
    const resultado = await this.flujoDocumentoServicio.marcarVistoBueno(
      idDocumento,
      participante,
      datos.realizarAccionComo,
      usuarioAuditoria
    )
    return this.success(resultado)
  }

  @ApiOperation({ summary: 'API para observar un documento' })
  @ApiBearerAuth()
  @ApiTags('Documentos')
  @Post('/:id/observar')
  async observarDocumento(
    @Req() req: Request,
    @Param() params: ParamIdDto,
    @Body() datos: ObservacionDocumentoDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const participante = this.getParticipante(req)
    const { id: idDocumento } = params
    const resultado = await this.flujoDocumentoServicio.observarDocumento(
      idDocumento,
      datos,
      participante,
      usuarioAuditoria
    )
    return this.successUpdate(resultado, Messages.DOCUMENTO_OBSERVADO)
  }

  @ApiOperation({ summary: 'API para verificar el duplicar de un documento' })
  @ApiBearerAuth()
  @ApiTags('Documentos')
  @Get('verificar-duplicar-documento/:id')
  async verificarDuplicarDocumento(
    @Req() req: Request,
    @Param() params: ParamIdDto,
    @Query() datos: TipoParticipanteDto
  ) {
    const { id: idDocumento } = params

    const usuarioAuditoria = this.getUser(req)
    const participante = this.getParticipante(req)

    await this.bandejaDocumentoServicio.verificarDuplicarDocumento(
      idDocumento,
      usuarioAuditoria,
      participante,
      datos.realizarAccionComo
    )

    return this.success(true)
  }

  @ApiOperation({
    summary:
      'API obtener los valores del documento y configuración de su plantilla',
  })
  @ApiBearerAuth()
  @ApiTags('Bandeja de documentos')
  @ApiDocSuccess(
    'Obtiene los valores del documento y la configuración de la plantilla',
    DocumentoDatosPlantilla
  )
  @Get('/:id/datos-plantilla')
  async obtenerPlantillaHtml(
    @Req() req: Request,
    @Param() params: ParamIdDto,
    @Query() filtroDatosPlantilla: FiltroDatosPlantillaDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const participante = this.getParticipante(req)
    const rolAuditoria = this.getRol(req)
    const resultado =
      await this.bandejaDocumentoServicio.obtenerDatosDocumentoPorPlantilla(
        params.id,
        filtroDatosPlantilla,
        participante,
        usuarioAuditoria,
        rolAuditoria
      )
    return this.success(resultado)
  }

  @ApiOperation({ summary: 'API para obtener un archivo pdf' })
  @ApiBearerAuth()
  @ApiTags('Documentos')
  @Get('/archivo/:nombre') // nombreFisico
  @ApiParam({
    name: 'nombre',
    type: String,
    required: true,
    description: 'Nombre uuid del archivo',
    example: 'archivo.pdf',
  })
  @ApiDocSuccess('Obtiene el archivo y devuelve el archivo blob')
  async obtenerArchivo(
    @Param() param: { nombre: string },
    @Req() req: Request,
    @Res() res: Response,
    @Query() datos: TipoParticipanteDto
  ) {
    const { nombre } = param

    const participante = this.getParticipante(req)
    const usuarioAuditoria = this.getUser(req)

    await this.documentosStorageServicio.verificarPermisoArchivo(
      nombre,
      datos,
      'documento',
      participante,
      usuarioAuditoria
    )

    await this.documentosStorageServicio.verificarExistenciaArchivoEnStorage(
      nombre,
      'documento'
    )

    const rutaArchivo = path.resolve(
      String(STORAGE_NFS_PATH_DOCUMENTOS),
      nombre
    )
    return await this.successFile(res, rutaArchivo)
  }

  @ApiOperation({ summary: 'API para obtener el archivo adjunto' })
  @ApiBearerAuth()
  @ApiTags('Documentos')
  @Get('/adjunto/demo')
  @ApiDocSuccess('Obtiene el archivo demo y devuelve el archivo blob')
  async obtenerArchivoAdjuntoDemo(@Res() res: Response) {
    const rutaArchivo = path.resolve(PUBLIC_PATH, 'demo-files', 'adjunto.pdf')
    return await this.successFile(res, rutaArchivo)
  }

  @ApiOperation({ summary: 'API que devuelve el archivo adjunto por nombre' })
  @ApiBearerAuth()
  @ApiTags('Documentos')
  @Get('/adjunto/:nombre') // nombreFisico
  @ApiParam({
    name: 'nombre',
    type: String,
    required: true,
    description: 'Nombre uuid del archivo',
    example: 'archivo.pdf',
  })
  @ApiDocSuccess('Obtiene el archivo y devuelve el archivo blob')
  async obtenerArchivoAdjunto(
    @Param() param: { nombre: string },
    @Res() res: Response,
    @Req() req: Request,
    @Query() datos: TipoParticipanteDto
  ) {
    const { nombre } = param

    const participante = this.getParticipante(req)
    const usuarioAuditoria = this.getUser(req)

    await this.documentosStorageServicio.verificarPermisoArchivo(
      nombre,
      datos,
      'adjunto',
      participante,
      usuarioAuditoria
    )
    await this.documentosStorageServicio.verificarExistenciaArchivoEnStorage(
      nombre,
      'adjunto'
    )

    const rutaArchivo = path.resolve(String(STORAGE_NFS_PATH_ADJUNTOS), nombre)
    return await this.successFile(res, rutaArchivo)
  }

  @ApiOperation({ summary: 'API para enviar un documento externo' })
  @ApiBearerAuth()
  @ApiTags('Documentos')
  @Post(`/externo/:id/enviar`)
  @ApiParam({
    name: 'id',
    type: String,
    required: true,
    description: 'Id del documento',
    example: '1',
  })
  @ApiDocSuccess('Envía el documento externo')
  async enviarDocumentoExterno(
    @Req() req: Request,
    @Param('id') idDocumento: string,
    @Body() datos: EnviarDocumentoExternoDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const participante = this.getParticipante(req)
    const rolAuditoria = this.getRol(req)
    const resultado =
      await this.flujoDocumentoExternoServicio.enviarDocumentoExterno(
        datos,
        idDocumento,
        participante,
        usuarioAuditoria,
        rolAuditoria
      )
    return this.success(resultado, Messages.DOCUMENTO_EXTERNO_ENVIADO)
  }

  //#region Firma digital
  @ApiOperation({ summary: 'API para obtener documentos por lote' })
  @ApiBearerAuth()
  @ApiTags('Documentos')
  @Post('firma/generacion/lote')
  async generarLoteBase64Firma(@Req() req, @Body() body: IdDocumentosDto) {
    const usuarioAuditoria = this.getUser(req)
    const { idDocumentos } = body
    const resultado =
      await this.firmaDocumentoService.obtenerDocumentosBase64Lote(
        idDocumentos,
        usuarioAuditoria
      )
    return this.successList(resultado)
  }

  @OmitirLogBitacora()
  @ApiOperation({ summary: 'API para firmar por lote' })
  @ApiBearerAuth()
  @ApiTags('Documentos')
  @Patch('firma/registro/lote')
  async registrarLoteBase64Firma(
    @Req() req: Request,
    @Body() body: RegistroLoteFirmaDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const resultado = await this.firmaDocumentoService.registrarLoteFirmaBase64(
      body,
      usuarioAuditoria
    )
    return this.success(resultado)
  }
  //#endregion Firma digital
}
