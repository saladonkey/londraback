import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  PreconditionFailedException,
} from '@nestjs/common'
import { BaseService } from '../../../../common/base'
import {
  EtiquetaParticipanteHRRepository,
  EtiquetaRepository,
} from '../repository'
import {
  CrearEtiquetaDto,
  EtiquetarDto,
  ModificarEtiquetaDto,
  RespuestaEtiquetaItemDto,
} from '../dto'
import { EntityManager } from 'typeorm'
import { Etiqueta } from '../entity'
import { AccionEtiqueta } from '../constant'
import { Messages } from '../../../../common/constants/response-messages'

@Injectable()
export class EtiquetasService extends BaseService {
  constructor(
    @Inject(EtiquetaRepository)
    private etiquetaRepositorio: EtiquetaRepository,
    @Inject(EtiquetaParticipanteHRRepository)
    private etiquetaParticipanteHRRepository: EtiquetaParticipanteHRRepository
  ) {
    super()
  }

  async listarPorUsuario(idUsuario: string, rolAuditoria: string) {
    const etiquetasBase = await this.etiquetaRepositorio.listarPorUsuario(
      idUsuario,
      rolAuditoria
    )

    const resultadoFinal: RespuestaEtiquetaItemDto[] = []
    const filtrarCampos = (nodo: Etiqueta) => {
      const subetiquetas: RespuestaEtiquetaItemDto[] = []
      for (const base of nodo.hijos || []) {
        subetiquetas.push(filtrarCampos(base))
      }
      // const cantidadHR = await this.etiquetaRepositorio.contar([nodo.id])
      const cantidadHR = 0
      return {
        id: nodo.id,
        nombre: nodo.nombre,
        color: nodo.color,
        cantidad: Number(cantidadHR),
        idEtiquetaPadre: nodo.idEtiquetaPadre,
        subetiquetas: subetiquetas,
        acciones: [
          AccionEtiqueta.ADICIONAR,
          AccionEtiqueta.MODIFICAR,
          AccionEtiqueta.ELIMINAR,
        ],
      }
    }

    for (const base of etiquetasBase) {
      const hijos = await this.etiquetaRepositorio.listarHijos(base)
      resultadoFinal.push(filtrarCampos(hijos))
    }

    return {
      adicionar: true,
      etiquetas: resultadoFinal,
    }
  }

  async crearEtiqueta(
    datos: CrearEtiquetaDto,
    rolAuditoria: string,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    if (datos.idEtiquetaPadre) {
      const existePadre = await this.etiquetaRepositorio.buscarPorId(
        datos.idEtiquetaPadre
      )
      if (!existePadre) {
        throw new PreconditionFailedException(
          'No se encuentró la etiqueta padre seleccionada'
        )
      }

      if (existePadre.idUsuario !== usuarioAuditoria) {
        throw new PreconditionFailedException(
          'La etiqueta padre debe estar registrada con el mismo usuario'
        )
      }
    }

    const existePorNombre = await this.etiquetaRepositorio.buscarPorNombre({
      nombre: datos.nombre,
      idUsuario: usuarioAuditoria,
      idRol: rolAuditoria,
      idEtiquetaPadre: datos.idEtiquetaPadre || null,
    })

    if (existePorNombre) {
      throw new PreconditionFailedException(
        `Ya existe el nombre de etiqueta que elegiste. Inténtalo con otro nombre.`
      )
    }

    return await this.etiquetaRepositorio.crear(
      {
        nombre: datos.nombre,
        color: datos.color,
        idUsuario: usuarioAuditoria,
        idRol: rolAuditoria,
        idEtiquetaPadre: datos.idEtiquetaPadre || null,
      },
      usuarioAuditoria,
      transaction
    )
  }

  async modificarEtiqueta(
    idEtiqueta: string,
    datos: ModificarEtiquetaDto,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    if (idEtiqueta === datos.idEtiquetaPadre) {
      throw new PreconditionFailedException(
        `La etiqueta "${datos.nombre}" no puede depender de sí misma.`
      )
    }

    const etiquetaEncontrada =
      await this.etiquetaRepositorio.buscarPorId(idEtiqueta)

    if (!etiquetaEncontrada) {
      throw new NotFoundException('Etiqueta no encontrada')
    }

    // Validar que el padre sea distinto a alguno de sus dependientes

    let etiquetaConDependenciaCircular = 0
    if (datos.idEtiquetaPadre) {
      const mpathEtiqueta =
        await this.etiquetaRepositorio.obtenerMpath(idEtiqueta)
      if (!(mpathEtiqueta && mpathEtiqueta[0]?.mpath)) {
        throw new PreconditionFailedException(
          `La etiqueta "${datos.nombre}" no tiene un nodo padre`
        )
      }

      etiquetaConDependenciaCircular =
        await this.etiquetaRepositorio.obtenerCantidadEtiquetasConDependenciaCircularDesdeMpath(
          mpathEtiqueta[0].mpath,
          datos.idEtiquetaPadre
        )
    }

    if (etiquetaConDependenciaCircular > 0) {
      throw new PreconditionFailedException(
        'La etiqueta actual no puede tener como padre a su propia dependencia (dependencia circular).'
      )
    }

    // Validaciones del propietario de la etiqueta

    if (etiquetaEncontrada.idUsuario !== usuarioAuditoria) {
      throw new ForbiddenException(
        'No tiene permisos para modificar esta etiqueta'
      )
    }

    if (datos.idEtiquetaPadre) {
      const existePadre = await this.etiquetaRepositorio.buscarPorId(
        datos.idEtiquetaPadre
      )
      if (!existePadre) {
        throw new PreconditionFailedException(
          'No se encuentró la etiqueta padre seleccionada'
        )
      }

      if (existePadre.idUsuario !== usuarioAuditoria) {
        throw new PreconditionFailedException(
          'La etiqueta padre debe estar registrada con el mismo usuario'
        )
      }
    }

    const existePorNombre = await this.etiquetaRepositorio.buscarPorNombre({
      nombre: datos.nombre,
      idUsuario: usuarioAuditoria,
      idRol: etiquetaEncontrada.idRol,
      idEtiquetaPadre: datos.idEtiquetaPadre || null,
    })

    if (existePorNombre && existePorNombre.id !== idEtiqueta) {
      throw new PreconditionFailedException(
        `Ya existe una etiqueta con el nombre que elegiste. Inténtalo con otro nombre.`
      )
    }

    await this.etiquetaRepositorio.actualizar(
      etiquetaEncontrada.id,
      {
        nombre: datos.nombre,
        color: datos.color,
      },
      usuarioAuditoria,
      transaction
    )

    if (etiquetaEncontrada.idEtiquetaPadre !== datos.idEtiquetaPadre) {
      await this.etiquetaRepositorio.cambiarPadre(
        etiquetaEncontrada.id,
        datos.idEtiquetaPadre || null,
        transaction
      )
    }
  }

  async eliminarEtiqueta(idEtiqueta: string, usuarioAuditoria: string) {
    const etiquetaEncontrada =
      await this.etiquetaRepositorio.buscarPorId(idEtiqueta)

    if (!etiquetaEncontrada) {
      throw new NotFoundException('Etiqueta no encontrada')
    }

    if (etiquetaEncontrada.idUsuario !== usuarioAuditoria) {
      throw new ForbiddenException(
        'No tiene permisos para eliminar esta etiqueta'
      )
    }

    const etiquetaBase =
      await this.etiquetaRepositorio.listarHijos(etiquetaEncontrada)

    const etiquetasID = this.obtenerEtiquetasID([etiquetaBase])

    const op = async (transaction: EntityManager) => {
      await this.etiquetaParticipanteHRRepository.eliminarPorEtiqueta(
        etiquetasID,
        transaction
      )
      await this.etiquetaRepositorio.eliminar(etiquetaBase, transaction)
    }

    await this.etiquetaRepositorio.runTransaction(op)

    return etiquetaBase?.hijos && etiquetaBase.hijos.length > 0
      ? Messages.ETIQUETA_CON_SUBETIQUETAS_ELIMINADA
      : Messages.ETIQUETA_SIN_SUBETIQUETAS_ELIMINADA
  }

  async etiquetar(datos: EtiquetarDto, usuarioAuditoria: string) {
    const etiquetaEncontrada = await this.etiquetaRepositorio.buscarPorId(
      datos.idEtiqueta
    )

    if (!etiquetaEncontrada) {
      throw new NotFoundException('Etiqueta no encontrada')
    }

    if (etiquetaEncontrada.idUsuario !== usuarioAuditoria) {
      throw new ForbiddenException(
        'No tiene permisos para asignar esta etiqueta'
      )
    }

    const existeAsignacion =
      await this.etiquetaParticipanteHRRepository.buscarEtiquetaHR({
        idEtiqueta: datos.idEtiqueta,
        idParticipanteHR: datos.idParticipanteHR,
      })

    if (
      existeAsignacion &&
      existeAsignacion.etiqueta.idUsuario !== usuarioAuditoria
    ) {
      throw new PreconditionFailedException(
        'La etiqueta no ha sido registrada con este usuario'
      )
    }

    if (existeAsignacion) {
      return { id: existeAsignacion.id }
    }

    return await this.etiquetaParticipanteHRRepository.etiquetar(
      {
        idEtiqueta: datos.idEtiqueta,
        idParticipanteHR: datos.idParticipanteHR,
      },
      usuarioAuditoria
    )
  }

  async removerEtiquetado(
    datos: EtiquetarDto,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const etiquetaEncontrada = await this.etiquetaRepositorio.buscarPorId(
      datos.idEtiqueta,
      transaction
    )

    if (!etiquetaEncontrada) {
      throw new NotFoundException('Etiqueta no encontrada')
    }

    if (etiquetaEncontrada.idUsuario !== usuarioAuditoria) {
      throw new ForbiddenException(
        'No tiene permisos para remover esta etiqueta'
      )
    }

    const existeAsignacion =
      await this.etiquetaParticipanteHRRepository.buscarEtiquetaHR(
        {
          idEtiqueta: datos.idEtiqueta,
          idParticipanteHR: datos.idParticipanteHR,
        },
        transaction
      )

    if (!existeAsignacion) {
      throw new PreconditionFailedException(
        'La etiqueta no se encuentra agregada a esta hoja de ruta'
      )
    }

    if (existeAsignacion.etiqueta.idUsuario !== usuarioAuditoria) {
      throw new PreconditionFailedException(
        'La etiqueta no ha sido registrada con este usuario'
      )
    }

    return await this.etiquetaParticipanteHRRepository.eliminarPorEtiquetaParticipante(
      {
        idEtiqueta: datos.idEtiqueta,
        idParticipanteHR: datos.idParticipanteHR,
      },
      transaction
    )
  }

  private obtenerEtiquetasID = (etiquetasBase: Etiqueta[]) => {
    const idsHR = new Set<string>()
    const extraerId = (nodo: Etiqueta) => {
      idsHR.add(nodo.id)
      nodo.hijos?.forEach((hijo) => extraerId(hijo))
    }
    etiquetasBase.forEach((hijo) => extraerId(hijo))
    return Array.from(idsHR.values())
  }
}
