import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common'
import { BaseController } from '../../../../common/base'
import { JwtAuthGuard } from '../../../../core/authentication/guards/jwt-auth.guard'
import { CasbinGuard } from '../../../../core/authorization/guards/casbin.guard'
import { HojaRutaService } from '../../hojas-ruta/service'
import { BandejaHojaRutaService } from '../service'
import { Request } from 'express'
import {
  ActualizarAsuntoHojaRutaDto,
  AgruparHojaRutaDto,
  AsignarEtiquetaDto,
  CrearHojaRutaDocumentoDto,
  DatosArchivarHojaRutaDto,
  FiltroListarDestinatariosDto,
  TransferirAlInterinoHrDto,
  TransferirTitularHrDto,
  VerificarCiteHojaRutaDto,
} from '../dto'
import {
  CerrarHojaRutaDto,
  DesarchivarHojaRutaDto,
  FiltroHojasRutaDto,
  FiltroListaReferenciasHojaRutaDto,
  ListaReferenciasHojaRutaDto,
  ListarSolicitudRespuestaDto,
  ReabrirHojaRutaDto,
} from '../../hojas-ruta/dto'
import { DerivarHojaRutaDto } from '../../solicitudes-ventanilla/dto'
import { ListaPermisosDerivacionDto } from '../../../admin/permisos-derivacion/dto'
import {
  ApiDocSuccessCreate,
  ApiDocSuccessList,
  ApiDocSuccessUpdate,
} from '../../../../common/decorators'
import { ApiDocSuccess } from '../../../../common/decorators/apidoc.decorator'
import { HojaRutaInfo, TipoParticipanteDto } from '../../bandeja-documentos/dto'
import { CrearAsociarDocumentoHrDto } from '../dto/crear-asociar-documento-hr.dto'
import { ParamIdDto } from '../../../../common/dto/params-id.dto'
import { Messages } from '../../../../common/constants/response-messages'
import { ApiBearerAuth, ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger'

@Controller('hojas-ruta')
@ApiTags('Hojas ruta')
@UseGuards(JwtAuthGuard, CasbinGuard)
export class BandejaHojaRutaController extends BaseController {
  constructor(
    private hojaRutaServicio: HojaRutaService,
    private bandejaHojaRutaServicio: BandejaHojaRutaService
  ) {
    super()
  }

  @ApiOperation({ summary: 'API para listar hojas de ruta pendientes' })
  @ApiBearerAuth()
  @ApiDocSuccessList(
    'Listar pendientes de hojas de ruta',
    ListarSolicitudRespuestaDto
  )
  @Get('/pendientes')
  async listarBandejaHojasRuta_Pendientes(
    @Req() req: Request,
    @Query() filtro: FiltroHojasRutaDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const participante = this.getParticipante(req)
    const resultado =
      await this.bandejaHojaRutaServicio.listarHojasRutaPendientes(
        filtro,
        participante,
        usuarioAuditoria
      )
    return this.successListRows(resultado)
  }

  @ApiOperation({ summary: 'API para recuperar la lista de destinatarios' })
  @ApiBearerAuth()
  @ApiDocSuccessList('Listar destinatarios', ListaPermisosDerivacionDto)
  @Get('/lista-destinatarios')
  async listarDestinatarios(
    @Req() req: Request,
    @Query() datos: FiltroListarDestinatariosDto
  ) {
    const participante = this.getParticipante(req)
    const usuarioAuditoria = this.getUser(req)
    const resultado = await this.bandejaHojaRutaServicio.listarDestinatarios(
      datos,
      participante,
      usuarioAuditoria
    )
    return this.successList(resultado)
  }

  @ApiOperation({ summary: 'API para listar hojas de ruta atendidas' })
  @ApiBearerAuth()
  @Get('/atendidas')
  async listarBuscarBandejaHojasRuta_Atendidas(
    @Req() req: Request,
    @Query() filtro: FiltroHojasRutaDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const participante = this.getParticipante(req)
    const resultado =
      await this.bandejaHojaRutaServicio.listarHojasRutaAtendidas(
        filtro,
        participante,
        usuarioAuditoria
      )
    return this.successListRows(resultado)
  }

  @ApiOperation({ summary: 'API para listar hojas de ruta archivadas' })
  @ApiBearerAuth()
  @Get('/archivadas')
  async listarBuscarBandejaHojasRuta_Archivadas(
    @Req() req: Request,
    @Query() filtro: FiltroHojasRutaDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const participante = this.getParticipante(req)
    const resultado =
      await this.bandejaHojaRutaServicio.listarHojasRutaArchivadas(
        filtro,
        participante,
        usuarioAuditoria
      )
    return this.successListRows(resultado)
  }

  @ApiOperation({ summary: 'API para archivar una hoja de ruta' })
  @ApiBearerAuth()
  @Post('/archivar')
  async archivarHojaRuta(
    @Req() req: Request,
    @Body() datos: DatosArchivarHojaRutaDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const participante = this.getParticipante(req)
    const resultado = await this.bandejaHojaRutaServicio.archivarHojaRuta(
      datos,
      participante,
      usuarioAuditoria
    )

    return this.success(resultado, Messages.HOJA_RUTA_ARCHIVADA_SUCCESS)
  }

  @ApiOperation({
    summary: 'API para listar hojas de ruta que se pueden referenciar',
  })
  @ApiBearerAuth()
  @ApiDocSuccessList(
    'Listar hojas de ruta que se pueden referenciar',
    ListaReferenciasHojaRutaDto
  )
  @Get('/referencias')
  async buscarReferencias(@Query() filtro: FiltroListaReferenciasHojaRutaDto) {
    const resultado =
      await this.hojaRutaServicio.buscarHojasRutaParaReferenciar(filtro)
    return this.successListRows(resultado)
  }

  @ApiOperation({ summary: 'API para buscar hojas de ruta por cite' })
  @ApiBearerAuth()
  @Get('/verifica-cite')
  async verificarCite(@Query() datos: VerificarCiteHojaRutaDto) {
    const resultado = await this.bandejaHojaRutaServicio.buscarHojaRutaPorCite(
      datos.cite
    )
    return this.success(resultado)
  }

  @ApiOperation({ summary: 'API para obtener el detalle de una hoja de ruta' })
  @ApiBearerAuth()
  @ApiDocSuccess('Obtener detalle hoja de ruta', HojaRutaInfo)
  @Get('/:id')
  async obtenerDetalleHojaRuta(
    @Req() req: Request,
    @Param() param: ParamIdDto,
    @Query() query: TipoParticipanteDto
  ) {
    const { id: idHojaRuta } = param
    const usuarioAuditoria = this.getUser(req)
    const participante = this.getParticipante(req)
    const resultado = await this.bandejaHojaRutaServicio.obtenerDetalle(
      idHojaRuta,
      query,
      participante,
      usuarioAuditoria
    )
    return this.success(resultado)
  }

  @ApiOperation({
    summary: 'API para descargar los archivos adjuntos de solicitudes externas',
  })
  @ApiBearerAuth()
  @ApiDocSuccess('Sincronizar archivos adjuntos')
  @Patch('/:id/adjuntos')
  async descargarAdjuntosSolicitudesExternas(
    @Req() req: Request,
    @Param() param: ParamIdDto
  ) {
    const { id: idHojaRuta } = param
    const usuarioAuditoria = this.getUser(req)
    await this.bandejaHojaRutaServicio.descargarAdjuntosSolicitudesExternas(
      idHojaRuta,
      usuarioAuditoria
    )
    return this.success(null)
  }

  @ApiOperation({ summary: 'API para derivar una hoja de ruta' })
  @ApiBearerAuth()
  @Post('/:id_hoja_ruta/derivar')
  async derivarHojaRuta(
    @Req() req: Request,
    @Param('id_hoja_ruta') idHojaRuta: string,
    @Body() datos: DerivarHojaRutaDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const participante = this.getParticipante(req)

    const resultado = await this.bandejaHojaRutaServicio.derivarHojaRuta(
      idHojaRuta,
      datos,
      participante,
      usuarioAuditoria
    )

    return this.success(resultado)
  }

  @ApiOperation({
    summary: 'API para crear un documento asociado a una hoja de ruta',
  })
  @ApiBearerAuth()
  @ApiDocSuccessCreate(
    'Crear documento asociado a una hoja de ruta',
    CrearAsociarDocumentoHrDto
  )
  @Post('/solicitar-asociacion-nuevo-documento')
  async crearDocumentoYSolicitarAsociacionAHojaRuta(
    @Req() req: Request,
    @Body() datos: CrearAsociarDocumentoHrDto
  ) {
    const participante = this.getParticipante(req)
    const usuarioAuditoria = this.getUser(req)
    const result =
      await this.bandejaHojaRutaServicio.crearDocumentoAsociadoAUnaHojaRuta(
        datos,
        participante,
        usuarioAuditoria
      )

    return this.successCreate(result)
  }

  @ApiOperation({ summary: 'API para crear una hoja de ruta con documento' })
  @ApiBearerAuth()
  @Post('/con-documento')
  async crearConDocumento(
    @Req() req: Request,
    @Body() datos: CrearHojaRutaDocumentoDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const participante = this.getParticipante(req)
    const resultado =
      await this.bandejaHojaRutaServicio.crearHojaRutaConDocumento(
        datos,
        participante,
        usuarioAuditoria
      )

    return this.successCreate(resultado, Messages.HOJA_RUTA_DOCUMENTO_CREATE)
  }

  @ApiOperation({ summary: 'API para eliminar una hoja de ruta' })
  @ApiBearerAuth()
  @Delete('/:id')
  async eliminarHojaRuta(
    @Req() req: Request,
    @Param() param: ParamIdDto,
    @Body() query: TipoParticipanteDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const participante = this.getParticipante(req)

    const { id: idHojaRuta } = param

    const resultado = await this.bandejaHojaRutaServicio.eliminarHojaRuta(
      idHojaRuta,
      query,
      participante,
      usuarioAuditoria
    )

    return this.successDelete(resultado, Messages.HOJA_RUTA_DELETE_SUCCESS)
  }

  @ApiOperation({ summary: 'API para agrupar una hoja de ruta' })
  @ApiBearerAuth()
  @ApiDocSuccessCreate('Agrupar hojas de ruta', AgruparHojaRutaDto)
  @Post('/agrupar-hoja-ruta')
  async agruparHojasRuta(
    @Req() req: Request,
    @Body() datos: AgruparHojaRutaDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const participante = this.getParticipante(req)

    const resultado = await this.bandejaHojaRutaServicio.agruparHojaRuta(
      datos,
      participante,
      usuarioAuditoria
    )

    return this.success(resultado)
  }

  @ApiOperation({ summary: 'API para cerrar una hoja de ruta' })
  @ApiBearerAuth()
  @ApiDocSuccessCreate('Cerrar hoja de ruta', CerrarHojaRutaDto)
  @Post('/:id/cerrar')
  async cerrarHojaRuta(
    @Body() datos: CerrarHojaRutaDto,
    @Req() req: Request,
    @Param() param: ParamIdDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const participante = this.getParticipante(req)
    const { id: idHojaRuta } = param

    const resultado = await this.bandejaHojaRutaServicio.cerrarHojaRuta(
      datos,
      idHojaRuta,
      participante,
      usuarioAuditoria
    )

    return this.success(resultado, Messages.HOJA_RUTA_CERRADA_SUCCESS)
  }

  @ApiOperation({ summary: 'API para verificar el cierre de una hoja de ruta' })
  @ApiBearerAuth()
  @Get('/:id/verificar-cierre')
  async verificarCierreHojaRuta(@Param() param: ParamIdDto) {
    const { id: idHojaRuta } = param

    const resultado =
      await this.bandejaHojaRutaServicio.verificarCierreHojaRuta(idHojaRuta)

    return this.success(resultado)
  }

  @ApiOperation({ summary: 'API para reabrir una hoja de ruta' })
  @ApiBearerAuth()
  @Patch('/:id/reabrir-hoja-ruta')
  async reabrirHojaRuta(
    @Body() datos: ReabrirHojaRutaDto,
    @Req() req: Request,
    @Param() param: ParamIdDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const participante = this.getParticipante(req)
    const { id: idHojaRuta } = param

    const resultado = await this.bandejaHojaRutaServicio.reabrirHojaRuta(
      idHojaRuta,
      datos,
      participante,
      usuarioAuditoria
    )

    return this.success(resultado, Messages.HOJA_RUTA_REABIERTA_SUCCESS)
  }

  @ApiOperation({ summary: 'API para desarchivar una hoja de ruta' })
  @ApiBearerAuth()
  @Post('/desarchivar')
  async desarchivarHojaRuta(
    @Body() datos: DesarchivarHojaRutaDto,
    @Req() req: Request
  ) {
    const usuarioAuditoria = this.getUser(req)
    const participante = this.getParticipante(req)

    const resultado = await this.bandejaHojaRutaServicio.desarchivarHojaRuta(
      datos,
      participante,
      usuarioAuditoria
    )

    return this.success(resultado)
  }

  @ApiOperation({
    summary:
      'API para recuperar el histórico de documentos de una hoja de ruta',
  })
  @ApiBearerAuth()
  @Get('/:id/historico-documentos')
  async historicoDocumentosHojaRuta(
    @Req() req: Request,
    @Param() param: ParamIdDto,
    @Query() query: TipoParticipanteDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const participante = this.getParticipante(req)
    const { id: idHojaRuta } = param

    const result =
      await this.bandejaHojaRutaServicio.historicoDocumentosHojaRuta(
        idHojaRuta,
        participante,
        query.realizarAccionComo,
        usuarioAuditoria
      )

    return this.success(result)
  }

  @ApiOperation({ summary: 'API para modificar el asunto de una hoja de ruta' })
  @ApiBearerAuth()
  @ApiDocSuccessUpdate('Modifica el asunto de una hoja de ruta')
  @ApiBody({ type: ActualizarAsuntoHojaRutaDto })
  @Patch('/:id/modificar-asunto')
  async modificarAsuntoHojaRuta(
    @Req() req: Request,
    @Param() param: ParamIdDto,
    @Body() datos: ActualizarAsuntoHojaRutaDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const participante = this.getParticipante(req)
    const { id: idHojaRuta } = param

    const resultado =
      await this.bandejaHojaRutaServicio.modificarAsuntoHojaRuta(
        idHojaRuta,
        datos,
        participante,
        usuarioAuditoria
      )

    return this.success(resultado, Messages.ASUNTO_HOJA_RUTA_MODIFICADO)
  }

  @ApiOperation({ summary: 'API para transferir hojas de ruta al titular' })
  @ApiBearerAuth()
  @ApiDocSuccessUpdate('Transferir hoja de ruta al titular')
  @Post('transferir-al-titular')
  async transferirAlTitular(
    @Body() datos: TransferirTitularHrDto,
    @Req() req: Request
  ) {
    const usuarioAuditoria = this.getUser(req)
    const participante = this.getParticipante(req)
    const { resultado, mensaje } =
      await this.bandejaHojaRutaServicio.transferirHojaRutaTitular(
        datos,
        participante,
        usuarioAuditoria
      )

    return this.success(resultado, mensaje)
  }

  @ApiOperation({ summary: 'API para transferir hojas de ruta al interino' })
  @ApiBearerAuth()
  @ApiDocSuccessUpdate('Transferir hoja de ruta al interino')
  @Post('transferir-al-interino')
  async transferirHojaRutaAlInterino(
    @Body() datos: TransferirAlInterinoHrDto,
    @Req() req: Request
  ) {
    const usuarioAuditoria = this.getUser(req)
    const participante = this.getParticipante(req)
    const { resultado, mensaje } =
      await this.bandejaHojaRutaServicio.transferirHojaRutaAlInterino(
        datos,
        participante,
        usuarioAuditoria
      )

    return this.success(resultado, mensaje)
  }

  @Post('/etiquetas/agregar')
  async agregarEtiqueta(
    @Req() req: Request,
    @Body() datos: AsignarEtiquetaDto
  ) {
    const participante = this.getParticipante(req)
    const usuarioAuditoria = this.getUser(req)
    const result = await this.bandejaHojaRutaServicio.agregarEtiqueta(
      datos,
      participante,
      usuarioAuditoria
    )
    return this.successCreate(result, Messages.HOJA_RUTA_ETIQUETA_ASIGNADA)
  }

  @Delete('/etiquetas/remover')
  async RemoverEtiqueta(
    @Req() req: Request,
    @Body() datos: AsignarEtiquetaDto
  ) {
    const participante = this.getParticipante(req)
    const usuarioAuditoria = this.getUser(req)
    const result = await this.bandejaHojaRutaServicio.removerEtiqueta(
      datos,
      participante,
      usuarioAuditoria
    )
    return this.successDelete(result, Messages.HOJA_RUTA_ETIQUETA_ELIMINADA)
  }
}
