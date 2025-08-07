import { BaseService } from '../../../common/base'
import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { Messages } from '../../../common/constants/response-messages'
import { ParametroRepository } from '../repository'
import { ActualizarParametroDto, CrearParametroDto } from '../dto'
import { ParametroEstado } from '../constant'
import { ConsultaParametroRepository } from '../repository/consulta'
import { EntityManager } from 'typeorm'

@Injectable()
export class ParametroService extends BaseService {
  constructor(
    @Inject(ConsultaParametroRepository)
    private consultaParametroRepositorio: ConsultaParametroRepository,

    @Inject(ParametroRepository)
    private parametroRepositorio: ParametroRepository
  ) {
    super()
  }

  async crear(parametroDto: CrearParametroDto, usuarioAuditoria: string) {
    const parametroRepetido =
      await this.consultaParametroRepositorio.buscarCodigo(parametroDto.codigo)

    if (parametroRepetido) {
      throw new ConflictException(Messages.REPEATED_PARAMETER)
    }

    return await this.parametroRepositorio.crear(parametroDto, usuarioAuditoria)
  }

  async actualizarDatos(
    id: string,
    parametroDto: ActualizarParametroDto,
    usuarioAuditoria: string
  ) {
    const parametro = await this.consultaParametroRepositorio.buscarPorId(id)
    if (!parametro) {
      throw new NotFoundException(Messages.EXCEPTION_DEFAULT)
    }
    await this.parametroRepositorio.actualizar(
      id,
      parametroDto,
      usuarioAuditoria
    )
    return { id }
  }

  async activar(idParametro: string, usuarioAuditoria: string) {
    const parametro =
      await this.consultaParametroRepositorio.buscarPorId(idParametro)
    if (!parametro) {
      throw new NotFoundException(Messages.EXCEPTION_DEFAULT)
    }
    const parametroDto = new ActualizarParametroDto()
    parametroDto.estado = ParametroEstado.ACTIVO
    await this.parametroRepositorio.actualizar(
      idParametro,
      parametroDto,
      usuarioAuditoria
    )
    return {
      id: idParametro,
      estado: parametroDto.estado,
    }
  }

  async inactivar(idParametro: string, usuarioAuditoria: string) {
    const parametro =
      await this.consultaParametroRepositorio.buscarPorId(idParametro)
    if (!parametro) {
      throw new NotFoundException(Messages.EXCEPTION_DEFAULT)
    }
    const parametroDto = new ActualizarParametroDto()
    parametroDto.estado = ParametroEstado.INACTIVO
    await this.parametroRepositorio.actualizar(
      idParametro,
      parametroDto,
      usuarioAuditoria
    )
    return {
      id: idParametro,
      estado: parametroDto.estado,
    }
  }

  async buscarParametrosPorGrupo(grupo: string, transaction?: EntityManager) {
    return await this.consultaParametroRepositorio.listarPorGrupo(
      grupo,
      transaction
    )
  }
}
