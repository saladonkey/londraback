import { BaseService } from '../../../../common/base'
import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
} from '@nestjs/common'
import { ConsultaProveidoRepository } from '../../repository/consulta'
import { CrearProveidoDto } from '../../dto/crear-proveido.dto'
import { ActualizarProveidoDto } from '../../dto/actualizar-proveido.dto'
import { ProveidoEstado } from '../../constant'
import { FiltroProveidosDto } from '../../dto/filtro-proveido.dto'

@Injectable()
export class ConsultaProveidoService extends BaseService {
  constructor(
    @Inject(ConsultaProveidoRepository)
    private consultaProveidoRepositorio: ConsultaProveidoRepository
  ) {
    super()
  }

  async listar(paginacionQueryDto: FiltroProveidosDto) {
    return await this.consultaProveidoRepositorio.listar(paginacionQueryDto)
  }

  async listarTodos() {
    return await this.consultaProveidoRepositorio.listarTodos()
  }

  async agregarProveido(
    nombreProveido: CrearProveidoDto,
    usuarioAuditoria: string
  ) {
    const { proveido } = nombreProveido
    const regex = /^[\p{L}\s]+$/u
    if (!regex.test(proveido)) {
      throw new BadRequestException('El campo solo puede contener letras.')
    }
    const proveidoRepetido =
      await this.consultaProveidoRepositorio.buscarProveido(nombreProveido)
    if (proveidoRepetido) {
      throw new ConflictException(`Ya existe un proveído con el mismo nombre`)
    }
    const result = await this.consultaProveidoRepositorio.agregarProveido(
      nombreProveido,
      usuarioAuditoria
    )
    return result
  }

  async actualizarProveido(
    idProveido: string,
    dataProveido: ActualizarProveidoDto,
    usuarioAuditoria: string
  ) {
    const result = await this.consultaProveidoRepositorio.actulizarProveido(
      idProveido,
      dataProveido,
      usuarioAuditoria
    )
    return result
  }

  async activarProveido(idProveido: string, usuarioAuditoria: string) {
    const dataProveido = new ActualizarProveidoDto()
    dataProveido.estado = ProveidoEstado.ACTIVO

    const result = await this.consultaProveidoRepositorio.actulizarProveido(
      idProveido,
      dataProveido,
      usuarioAuditoria
    )
    return result
  }

  async desactivarProveido(idProveido: string, usuarioAuditoria: string) {
    const dataProveido = new ActualizarProveidoDto()
    dataProveido.estado = ProveidoEstado.INACTIVO

    const result = await this.consultaProveidoRepositorio.actulizarProveido(
      idProveido,
      dataProveido,
      usuarioAuditoria
    )
    return result
  }

  async eliminarProveido(idProveido: string) {
    const result =
      await this.consultaProveidoRepositorio.eliminarProveido(idProveido)

    return result
  }
}
