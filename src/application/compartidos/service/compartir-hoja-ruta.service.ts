import {
  Inject,
  Injectable,
  NotFoundException,
  PreconditionFailedException,
} from '@nestjs/common'
import { BaseService } from '../../../common/base'
import {
  AccesoDocumentoRepository,
  AccesoHojaRutaRepository,
} from '../repository'
import {
  ActualizarUsuarioCompartidoDto,
  CrearUsuarioCompartidoParaHojaRutaDto,
  EliminarUsuarioCompartidoDto,
  FiltroBandejaCompartidosConmigoDto,
  HojaRutaCompartidaDetalleDto,
  ItemHojaRutaCompartidaDto,
  UsuarioCompartidoItemDto,
} from '../dto'
import { ListaCantidadType } from '../../../common/dto/abstract-controller.dto'
import { UtilService } from '../../../common/lib/util.service'
import {
  ParamTipoAsignacionCargo,
  ParamTipoParticipanteHR,
} from '../../../common/constants/parametro.enum'
import dayjs from 'dayjs'
import { Usuario } from '../../../core/usuario/entity/usuario.entity'
import {
  agruparParticipantesHojaRuta,
  armarParticipanteItemParaHojaRuta,
  verificaSiPuedoCompartirHojaRuta,
} from '../utilitarios'
import { EntityManager } from 'typeorm'
import { ParticipanteCompartidoDto } from '../dto/item-usuario-compartido.dto'

@Injectable()
export class CompartirHojaRutaService extends BaseService {
  constructor(
    @Inject(AccesoHojaRutaRepository)
    private accesoHojaRutaRepositorio: AccesoHojaRutaRepository,
    @Inject(AccesoDocumentoRepository)
    private accesoDocumentoRepositorio: AccesoDocumentoRepository
  ) {
    super()
  }

  async listardoHojasRutaCompartidasConmigo(
    filtro: FiltroBandejaCompartidosConmigoDto,
    usuarioAuditoria: string
  ) {
    const [rows, count] =
      await this.accesoHojaRutaRepositorio.listarHojasRutaCompartidasConmigo(
        filtro,
        usuarioAuditoria
      )

    const filasConFormato = rows.map((hojaRuta) => {
      const accesoHR =
        hojaRuta.accesoHojaRutaList.length > 0
          ? hojaRuta.accesoHojaRutaList[0]
          : null
      const usuarioCreacion = (accesoHR?.usuarioCreacion ||
        null) as unknown as Usuario | null
      const item: ItemHojaRutaCompartidaDto = {
        id: hojaRuta.id,
        cite: hojaRuta.cite.cite || '',
        estado: hojaRuta.estado,
        asunto: hojaRuta.asunto,
        compartidoPor: {
          idUsuario: usuarioCreacion?.id || '',
          nombre: usuarioCreacion?.persona
            ? UtilService.armarNombreCompleto(usuarioCreacion.persona)
            : '',
          cargo:
            usuarioCreacion?.usuarioCargo
              .map((uCargo) => {
                const nombreCargoAsignado =
                  UtilService.armarNombreCargoAsignado({
                    tituloCargo: uCargo.cargo.nombre,
                    esInterino:
                      uCargo.tipoAsignacion ===
                      ParamTipoAsignacionCargo.INTERINO,
                  })
                return nombreCargoAsignado
              })
              .join(' - ') || '',
          genero: usuarioCreacion?.persona.genero || undefined,
          srcFoto: usuarioCreacion?.persona.fotoPerfil
            ? UtilService.armarURLSegura(
                String(process.env.URL_BACKEND),
                `storage/foto-perfil`,
                usuarioCreacion.persona.fotoPerfil
              )
            : undefined,
        },
        fechaCreacion: dayjs(hojaRuta.fechaCreacion).format('YYYY-MM-DD'),
      }
      return item
    })

    const resultado: ListaCantidadType<ItemHojaRutaCompartidaDto> = [
      filasConFormato,
      count,
    ]
    return resultado
  }

  async obtenerDetalleParaCompartir(
    idHojaRuta: string,
    usuarioAuditoria: string
  ) {
    const hojaRuta =
      await this.accesoHojaRutaRepositorio.buscarHojaRuta(idHojaRuta)

    if (!hojaRuta) {
      throw new NotFoundException('No se encontró la hoja de ruta solicitada')
    }

    const { sePuedeCompartir, puedoCompartirlo } =
      verificaSiPuedoCompartirHojaRuta(hojaRuta, usuarioAuditoria)

    if (!sePuedeCompartir) {
      throw new PreconditionFailedException(
        'La hoja de ruta no puede ser compartida'
      )
    }

    if (!puedoCompartirlo) {
      throw new PreconditionFailedException(
        'No tiene permisos para compartir esta hoja de ruta'
      )
    }

    const usuariosCompartidos =
      await this.accesoHojaRutaRepositorio.buscarUsuariosCompartidos(idHojaRuta)

    const resultado: HojaRutaCompartidaDetalleDto = {
      usuariosCompartidos: usuariosCompartidos.map((usuario) => {
        const accesoHojaRuta =
          usuario.accesoHojaRutaList.length > 0
            ? usuario.accesoHojaRutaList[0]
            : null

        const usuarioCreacionInfo =
          accesoHojaRuta && 'usuarioCreacion' in accesoHojaRuta
            ? (accesoHojaRuta.usuarioCreacion as unknown as Usuario)
            : null

        const usuarioCompartidoItem: UsuarioCompartidoItemDto = {
          idUsuario: usuario.id,
          nombre: UtilService.armarNombreCompleto(usuario.persona),
          cargo: usuario.usuarioCargo
            .map((uCargo) => uCargo.cargo.nombre)
            .join(', '),
          fechaExpiracion: accesoHojaRuta?.fechaExpiracion
            ? dayjs(accesoHojaRuta.fechaExpiracion).format('YYYY-MM-DD')
            : null,
          genero: usuario.persona.genero || null,
          fechaPermiso: dayjs(accesoHojaRuta?.fechaCreacion).format(
            'YYYY-MM-DD'
          ),
          srcFoto: usuario.persona.fotoPerfil
            ? UtilService.armarURLSegura(
                String(process.env.URL_BACKEND),
                `storage/foto-perfil`,
                usuario.persona.fotoPerfil
              )
            : null,
          usuarioAsignacion: {
            nombre: usuarioCreacionInfo
              ? UtilService.armarNombreCompleto(usuarioCreacionInfo.persona)
              : '',
            cargo: String(
              usuarioCreacionInfo?.usuarioCargo
                .map((uCargo) => uCargo.cargo.nombre)
                .join(', ')
            ),
            genero: usuarioCreacionInfo?.persona.genero || null,

            srcFoto: usuarioCreacionInfo?.persona.fotoPerfil
              ? UtilService.armarURLSegura(
                  String(process.env.URL_BACKEND),
                  `storage/foto-perfil`,
                  usuarioCreacionInfo.persona.fotoPerfil
                )
              : null,
          },
        }
        return usuarioCompartidoItem
      }),
      participantes: agruparParticipantesHojaRuta(
        armarParticipanteItemParaHojaRuta(hojaRuta.participantes)
      ).map((item) => {
        const participanteInfo: ParticipanteCompartidoDto = {
          idUsuario: item.participante.idUsuario || null,
          cargo: item.participante.subtitulo,
          fechaExpiracion: null,
          genero: item.participante.genero || null,
          nombre: item.participante.titulo,
          tipoParticipante: item.labelAgrupacion.join(', '),
          srcFoto: item.participante.fotoUrl || null,
        }
        return participanteInfo
      }),
      puedeCompartir: puedoCompartirlo,
    }
    return resultado
  }

  async crearUsuarioCompartido(
    idHojaRuta: string,
    datos: CrearUsuarioCompartidoParaHojaRutaDto,
    usuarioAuditoria: string
  ) {
    if (datos.usuarios.length === 0) {
      throw new PreconditionFailedException(
        'Debe especificar al menos 1 usuario'
      )
    }

    await this._validarSiPuedoCrearActualizarEliminar(
      idHojaRuta,
      usuarioAuditoria
    )

    const accesoHojaRutaList: Array<{
      idHojaRuta: string
      idUsuario: string | null
      idOrganismo: string | null
      compartidoPorAdmin: boolean
      compartidoPorOtroUsuario: boolean
      porDerivacion: boolean
      fechaExpiracion: Date | null
    }> = []

    if (datos.usuarios.find((item) => item.id === usuarioAuditoria)) {
      throw new PreconditionFailedException(
        'No se puede compartir la hoja de ruta a si mismo'
      )
    }

    // USUARIOS QUE PARTICIPARON DEL FLUJO DE LA HOJA DE RUTA
    const participantesUsuariosHR =
      await this.accesoHojaRutaRepositorio.buscarTodosParticipantesHR(
        idHojaRuta,
        [ParamTipoParticipanteHR.USUARIO]
      )

    // USUARIOS A LOS QUE YA SE COMPARTIÓ LA HOJA DE RUTA
    const usuariosCompartidos =
      await this.accesoHojaRutaRepositorio.buscarUsuariosCompartidosSimple(
        idHojaRuta
      )

    const setIdUsuariosHR = new Set<string>([
      ...participantesUsuariosHR
        .map((item) => item.idUsuario)
        .filter((id) => id !== null),
      ...usuariosCompartidos
        .map((item) => item.idUsuario)
        .filter((id) => id !== null),
    ])

    this.logger.debug('IDS usuarios con acceso HR', {
      setIdUsuariosHR: Array.from(setIdUsuariosHR),
    })

    for (const [index, usuarioItem] of datos.usuarios.entries()) {
      if (setIdUsuariosHR.has(usuarioItem.id)) {
        // OMITIMOS A LOS USUARIOS QUE YA TIENEN ACCESO A LA HOJA DE RUTA
        continue
      }

      const { fechaExpiracion } = await this.validacionUsuarioCompartido(
        usuarioItem,
        index
      )

      accesoHojaRutaList.push({
        idHojaRuta,
        idUsuario: usuarioItem.id,
        idOrganismo: null,
        compartidoPorAdmin: false,
        compartidoPorOtroUsuario: true,
        porDerivacion: false,
        fechaExpiracion: fechaExpiracion ? fechaExpiracion.toDate() : null,
      })
    }

    if (accesoHojaRutaList.length === 0) {
      this.logger.debug(
        `0 usuarios nuevos para compartir la hoja de ruta ${idHojaRuta}`
      )
      return true
    }

    const op = async (transaction: EntityManager) => {
      return await this.accesoHojaRutaRepositorio.crearEnLote(
        accesoHojaRutaList,
        usuarioAuditoria,
        transaction
      )
    }

    return await this.accesoHojaRutaRepositorio.runTransaction(op)
  }

  private async validacionUsuarioCompartido(
    usuarioItem: { id: string; fechaExpiracion: string | null },
    index?: number
  ) {
    // VERIFICA SI EXISTE USUARIO
    const usuarioACompartir =
      await this.accesoDocumentoRepositorio.buscarUsuarioActivo(usuarioItem.id)
    if (!usuarioACompartir) {
      throw new PreconditionFailedException(
        `No se encontró al usuario al que se desea compartir la hoja de ruta${index ? ` (registro nro ${index + 1})` : ''}`
      )
    }

    const fechaExpiracion = usuarioItem.fechaExpiracion
      ? dayjs(usuarioItem.fechaExpiracion, 'YYYY-MM-DD').endOf('day')
      : null

    const nombreUsuario = UtilService.armarNombreCompleto(
      usuarioACompartir.persona
    )

    // VERIFICA LA FECHA DE EXPIRACIÓN
    if (usuarioItem.fechaExpiracion) {
      const fechaActual = dayjs().startOf('day')
      if (fechaExpiracion && fechaExpiracion.isBefore(fechaActual)) {
        throw new PreconditionFailedException(
          `La fecha de expiración debe ser igual o mayor a hoy para ${nombreUsuario}`
        )
      }
    }

    return {
      fechaExpiracion,
      usuarioACompartir,
    }
  }

  async actualizarUsuarioCompartido(
    idHojaRuta: string,
    datos: ActualizarUsuarioCompartidoDto,
    usuarioAuditoria: string
  ) {
    await this._validarSiPuedoCrearActualizarEliminar(
      idHojaRuta,
      usuarioAuditoria
    )

    const { fechaExpiracion, usuarioACompartir } =
      await this.validacionUsuarioCompartido({
        id: datos.idUsuario,
        fechaExpiracion: datos.fechaExpiracion,
      })

    await this.accesoHojaRutaRepositorio.cambiarFechaExpiracion(
      idHojaRuta,
      usuarioACompartir.id,
      {
        fechaExpiracion: fechaExpiracion ? fechaExpiracion.toDate() : null,
      },
      usuarioAuditoria
    )

    const resultado = {
      nombreUsuario: UtilService.armarNombreCompleto(usuarioACompartir.persona), // nombre del usuario al que se le compartió la hoja de ruta
    }
    return resultado
  }

  async eliminarUsuarioCompartido(
    idHojaRuta: string,
    datos: EliminarUsuarioCompartidoDto,
    usuarioAuditoria: string
  ) {
    await this._validarSiPuedoCrearActualizarEliminar(
      idHojaRuta,
      usuarioAuditoria
    )
    const usuarioACompartir =
      await this.accesoDocumentoRepositorio.buscarUsuarioActivo(datos.idUsuario)

    if (!usuarioACompartir) {
      throw new PreconditionFailedException(
        'No se encontró al usuario al que se desea compartir el documento'
      )
    }

    await this.accesoHojaRutaRepositorio.eliminar(
      idHojaRuta,
      usuarioACompartir.id
    )

    const resultado = {
      nombreUsuario: UtilService.armarNombreCompleto(usuarioACompartir.persona), // nombre del usuario al que se le compartió la hoja de ruta
    }
    return resultado
  }

  async eliminarTodosUsuariosCompartidos(
    idHojaRuta: string,
    usuarioAuditoria: string
  ) {
    await this._validarSiPuedoCrearActualizarEliminar(
      idHojaRuta,
      usuarioAuditoria
    )
    return await this.accesoHojaRutaRepositorio.eliminar(idHojaRuta, null)
  }

  async existeHojaRutaCompartida(
    idHojaRuta: string,
    idUsuario: string
  ): Promise<boolean> {
    const hojaRutaCompartida =
      await this.accesoHojaRutaRepositorio.buscarHojaRutaCompartida(
        idHojaRuta,
        idUsuario
      )

    if (!hojaRutaCompartida) {
      return false
    }

    const fechaExpiracion = hojaRutaCompartida.fechaExpiracion
      ? dayjs(hojaRutaCompartida.fechaExpiracion)
      : null

    if (!fechaExpiracion) {
      return true
    }

    const fechaActual = dayjs()
    const accesoVigente = fechaExpiracion.isAfter(fechaActual)
    return accesoVigente
  }

  private async _validarSiPuedoCrearActualizarEliminar(
    idHojaRuta: string,
    usuarioAuditoria: string
  ) {
    const hojaRuta =
      await this.accesoHojaRutaRepositorio.buscarHojaRuta(idHojaRuta)

    if (!hojaRuta) {
      throw new NotFoundException('No se encontró la hoja de ruta solicitada')
    }

    const { sePuedeCompartir, puedoCompartirlo } =
      verificaSiPuedoCompartirHojaRuta(hojaRuta, usuarioAuditoria)

    if (!sePuedeCompartir) {
      throw new PreconditionFailedException(
        'La hoja de ruta no puede ser compartida'
      )
    }

    if (!puedoCompartirlo) {
      throw new PreconditionFailedException(
        'No tiene permisos para compartir esta hoja de ruta'
      )
    }
  }
}
