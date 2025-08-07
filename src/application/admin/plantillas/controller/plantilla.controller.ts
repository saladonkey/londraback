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
  StreamableFile,
  UseGuards,
} from '@nestjs/common'
import { JwtAuthGuard } from '../../../../core/authentication/guards/jwt-auth.guard'
import { CasbinGuard } from '../../../../core/authorization/guards/casbin.guard'
import { BaseController } from '../../../../common/base'
import { Request } from 'express'
import {
  ActualizarPlantillaDto,
  CrearPlantillaDto,
  FiltroPlantillasDto,
  RespuestaPlantillasDto,
} from '../dto'
import { PlantillaService } from '../service'
import { PaginacionQueryDto } from '../../../../common/dto/paginacion-query.dto'
import { ParamIdDto } from '../../../../common/dto/params-id.dto'
import {
  ApiDocSuccessCreate,
  ApiDocSuccessList,
  ApiDocSuccessUpdate,
} from '../../../../common/decorators'
import { ApiBearerAuth, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger'
import { ApiDocSuccess } from '../../../../common/decorators/apidoc.decorator'
import path, { extname, join } from 'path'
import { FileService } from '../../../../common/lib/file.service'
import { createReadStream } from 'fs'
import { ReadStream } from 'typeorm/browser/platform/BrowserPlatformTools'
import {
  ID_PLANTILLA_DOCUMENTO_EXTERNO_DIGITAL,
  ID_PLANTILLA_DOCUMENTO_EXTERNO_PRESENCIAL,
  STORAGE_NFS_PATH_TEMPORAL,
} from '../../../../common/constants'
import { Messages } from '../../../../common/constants/response-messages'

@Controller('admin/documentos')
@ApiTags('Documentos')
@UseGuards(JwtAuthGuard, CasbinGuard)
export class PlantillaController extends BaseController {
  constructor(private plantillaServicio: PlantillaService) {
    super()
  }

  @ApiOperation({ summary: 'API para crear una plantilla de documento' })
  @ApiBearerAuth()
  @ApiDocSuccessCreate(
    'Creación de una nueva plantilla de documento',
    CrearPlantillaDto
  )
  @Post('/plantillas')
  async crearPlantilla(@Req() req: Request, @Body() datos: CrearPlantillaDto) {
    const usuarioAuditoria = this.getUser(req)
    const result = await this.plantillaServicio.crearPlantilla(
      datos,
      usuarioAuditoria
    )
    return this.successCreate(result, Messages.PLANTILLA_CREATE)
  }

  @ApiOperation({
    summary: 'API para crear y publicar una plantilla de documento',
  })
  @ApiBearerAuth()
  @ApiDocSuccessCreate(
    'Creación y publición de una nueva plantilla de documento',
    CrearPlantillaDto
  )
  @Post('/plantillas/crear-publicar')
  async crearYPublicarPlantilla(
    @Req() req: Request,
    @Body() datos: CrearPlantillaDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const result = await this.plantillaServicio.crearYPublicarPlantilla(
      datos.id,
      datos,
      usuarioAuditoria
    )
    return this.successCreate(result, Messages.PLANTILLA_CREATE)
  }

  @ApiOperation({
    summary: 'API para recuperar la lista de platillas de documentos',
  })
  @ApiBearerAuth()
  @ApiDocSuccessList(
    'Devuelve la lista de plantillas de documentos',
    RespuestaPlantillasDto
  )
  @Get('/plantillas')
  async listarPlantillas(@Query() paginacionQueryDto: FiltroPlantillasDto) {
    paginacionQueryDto.excluirIdPlantillas = [
      ID_PLANTILLA_DOCUMENTO_EXTERNO_DIGITAL,
      ID_PLANTILLA_DOCUMENTO_EXTERNO_PRESENCIAL,
    ]
    const result =
      await this.plantillaServicio.listarPlantillas(paginacionQueryDto)
    return this.successListRows(result)
  }

  @ApiOperation({
    summary:
      'API para recuperar la lista de planillas utilizadas por ventanilla digital y física',
  })
  @ApiBearerAuth()
  @ApiDocSuccessList(
    'Devuelve la lista de plantillas utilizadas por ventanilla Digital y Física',
    RespuestaPlantillasDto
  )
  @Get('/plantillas-ventanilla')
  async listarPlantillasUtilizadasPorVentanilla(
    @Query() paginacionQueryDto: FiltroPlantillasDto
  ) {
    paginacionQueryDto.idsPlantillas = [
      ID_PLANTILLA_DOCUMENTO_EXTERNO_DIGITAL,
      ID_PLANTILLA_DOCUMENTO_EXTERNO_PRESENCIAL,
    ]

    const result =
      await this.plantillaServicio.listarPlantillas(paginacionQueryDto)
    return this.successListRows(result)
  }

  @ApiOperation({
    summary:
      'API para recuperar la lista de plantillas para asignar permisos de visión',
  })
  @ApiBearerAuth()
  @ApiDocSuccessList(
    `Devuelve la lista de todas plantillas de documentos,
     para asignar permisos de visión de documentos`,
    RespuestaPlantillasDto
  )
  @Get('/plantillas-permisos-documentos')
  async listarPlantillasAdmin(
    @Query() paginacionQueryDto: FiltroPlantillasDto
  ) {
    const result =
      await this.plantillaServicio.listarPlantillas(paginacionQueryDto)
    return this.successListRows(result)
  }

  @ApiOperation({
    summary: 'API para recuperar la lista de ids de plantillas ',
  })
  @ApiBearerAuth()
  @Get('/lista-ids-plantillas-permisos-documentos')
  async listarIdsPlantillasAdmin(
    @Query() paginacionQueryDto: FiltroPlantillasDto
  ) {
    const result =
      await this.plantillaServicio.listarIdsPlantillas(paginacionQueryDto)
    return this.success(result)
  }

  @ApiOperation({ summary: 'API para recuperar cargos' })
  @ApiBearerAuth()
  @ApiDocSuccess('Devuelve la plantilla de documento por id')
  @ApiParam({
    description: 'id de la plantilla de documento',
    required: true,
    example: '1',
    name: 'id',
  })
  @Get('/plantillas/:id')
  async obtenerPlantilla(@Param() params: ParamIdDto) {
    const { id: idPlantilla } = params
    const result =
      await this.plantillaServicio.obtenerPlantillaPorId(idPlantilla)
    return this.success(result)
  }

  @ApiOperation({ summary: 'API para actualizar las plantillas de documentos' })
  @ApiBearerAuth()
  @ApiDocSuccessUpdate('Actualización de las plantillas de documentos')
  @ApiParam({
    description: 'id de la plantilla de documento',
    required: true,
    example: '1',
    name: 'id',
  })
  @Patch('/plantillas/:id')
  async actualizarPlantilla(
    @Req() req: Request,
    @Param() params: ParamIdDto,
    @Body() datos: ActualizarPlantillaDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const { id: idPlantilla } = params
    const result = await this.plantillaServicio.actualizarPlantilla(
      idPlantilla,
      datos,
      usuarioAuditoria
    )
    return this.success(result, Messages.PLANTILLA_UPDATE)
  }

  @ApiOperation({
    summary: 'API para actualizar la validez legal de un tipo de documento',
  })
  @ApiBearerAuth()
  @ApiDocSuccessUpdate(
    'Cambia la validez legal de un determinado tipo de documento'
  )
  @ApiParam({
    description: 'id de la plantilla de documento',
    required: true,
    example: '1',
    name: 'id',
  })
  @Patch('/plantillas/:id/cambiar-validez-legal')
  async cambiarValidezLegal(@Req() req: Request, @Param() params: ParamIdDto) {
    const usuarioAuditoria = this.getUser(req)
    const { id: idPlantilla } = params
    const result = await this.plantillaServicio.cambiarValidezLegal(
      idPlantilla,
      usuarioAuditoria
    )
    return this.success(result, Messages.PLANTILLA_VALIDEZ_LEGAL_CHANGED)
  }

  @ApiOperation({
    summary: 'API para despublicar la plantilla de un documento',
  })
  @ApiBearerAuth()
  @Patch('/plantillas/:id/despublicar')
  async inactivar(@Req() req: Request, @Param() params: ParamIdDto) {
    const { id: idPlantilla } = params
    const usuarioAuditoria = this.getUser(req)

    const result = await this.plantillaServicio.despublicar(
      idPlantilla,
      usuarioAuditoria
    )
    return this.successUpdate(result, Messages.PLANTILLA_UNPUBLISH)
  }

  @ApiOperation({ summary: 'API para publicar la plantilla de un documento' })
  @ApiBearerAuth()
  @Patch('/plantillas/:id/publicar')
  async activar(@Req() req: Request, @Param() params: ParamIdDto) {
    const { id: idPlantilla } = params
    const usuarioAuditoria = this.getUser(req)

    const result = await this.plantillaServicio.publicar(
      idPlantilla,
      usuarioAuditoria
    )

    return this.successUpdate(result, Messages.PLANTILLA_PUBLISH)
  }

  @ApiOperation({ summary: 'API para eliminar la plantilla de un documento' })
  @ApiBearerAuth()
  @Delete('/plantillas/:id')
  async eliminar(@Param() params: ParamIdDto) {
    const { id: idPlantilla } = params

    const result = await this.plantillaServicio.eliminar(idPlantilla)

    return this.successDelete(result, Messages.PLANTILLA_DELETE)
  }

  @ApiOperation({ summary: 'API para duplicar la plantilla de un documento' })
  @ApiBearerAuth()
  @Post('/plantillas/:id/duplicar')
  async duplicarPlantilla(@Req() req: Request, @Param('id') id: string) {
    const usuarioAuditoria = this.getUser(req)
    const result = await this.plantillaServicio.duplicarPlantilla(
      id,
      usuarioAuditoria
    )
    return this.successCreate(result)
  }

  @ApiOperation({
    summary: 'API para recuperar los componentes de un documento',
  })
  @ApiBearerAuth()
  @ApiDocSuccessList(
    'Devuelve la lista de componentes para documentos',
    RespuestaPlantillasDto
  )
  @Get('/componentes')
  async listarComponentes(@Query() paginacionQueryDto: PaginacionQueryDto) {
    const result =
      await this.plantillaServicio.listarComponentes(paginacionQueryDto)
    return this.successList(result)
  }

  @ApiOperation({
    summary: 'API para recuperar el pdf de la plantilla de un documento',
  })
  @ApiBearerAuth()
  @ApiDocSuccess('Devuelve el pdf de la plantilla de documento por id')
  @ApiParam({
    description: 'id de la plantilla de documento',
    required: true,
    example: '1',
    name: 'id',
  })
  @Post('/plantillas/:id/pdf')
  async generarPdfPlantilla(@Param() params: ParamIdDto): Promise<ReadStream> {
    const { id: idPlantilla } = params
    const result =
      await this.plantillaServicio.descargarPlantillaPdf(idPlantilla)
    const rutaStorage = extname(result as string).split('.')

    const file = createReadStream(
      join(String(STORAGE_NFS_PATH_TEMPORAL), `${rutaStorage[1]}/${result}`)
    )

    // eliminar el archivo
    await FileService.removeFile(
      path.resolve(
        String(STORAGE_NFS_PATH_TEMPORAL),
        `${rutaStorage[1]}/${result}`
      )
    ).catch((err) => this.logger.error(err))

    return new StreamableFile(file, {
      type: 'application/pdf',
    })
  }

  @ApiOperation({
    summary: 'API para recuperar el HTML de la plantilla de un documento',
  })
  @ApiBearerAuth()
  @ApiDocSuccess('Devuelve el HTML de la plantilla de documento por id')
  @ApiParam({
    description: 'id de la plantilla de documento',
    required: true,
    example: '1',
    name: 'id',
  })
  @Post('/plantillas/:id/html')
  async generarHTMLPlantilla(@Param() params: ParamIdDto) {
    const { id: idPlantilla } = params
    const result =
      await this.plantillaServicio.armarDatosHTMLPlantilla(idPlantilla)

    return this.success(result)
  }
}
