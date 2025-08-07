import {
  Inject,
  Injectable,
  NotFoundException,
  PreconditionFailedException,
} from '@nestjs/common'
import { BaseService } from '../../../common/base'
import { AccesoDocumentoRepository } from '../repository'
import {
  ActualizarConfigPermisoCompartidoDto,
  EliminarUsuarioCompartidoDto,
  FiltroBandejaCompartidosConmigoDto,
  FiltrosBuscarUsuariosDto,
  ItemDocumentoCompartidoDto,
  ItemUsuarioCompartirDto,
  DocumentoCompartidoDetalleDto,
  UsuarioCompartidoItemDto,
  CrearUsuarioCompartidoParaDocumentoDto,
  ActualizarUsuarioCompartidoDto,
} from '../dto'
import {
  ListaCantidadType,
  ParticipanteAuditoria,
} from '../../../common/dto/abstract-controller.dto'
import { UtilService } from '../../../common/lib/util.service'
import {
  ParamTipoAsignacionCargo,
  ParamTipoCargo,
  ParamTipoParticipacionDoc,
} from '../../../common/constants/parametro.enum'
import dayjs from 'dayjs'
import { Usuario } from '../../../core/usuario/entity/usuario.entity'
import { ConfigDocRepository } from '../../correspondencia/documentos/repository'
import {
  agruparParticipantesDeDocumento,
  armarParticipanteItemParaDocumento,
  verificaSiPuedoCompartirDocumento,
} from '../utilitarios'
import { EntityManager } from 'typeorm'
import { RealizarAccionComo } from '../../correspondencia/hojas-ruta/constant'
import { CargoService } from '../../admin/cargos/service'
import { Messages } from '../../../common/constants/response-messages'

@Injectable()
export class CompartirDocumentoService extends BaseService {
  constructor(
    @Inject(AccesoDocumentoRepository)
    private accesoDocumentoRepositorio: AccesoDocumentoRepository,
    @Inject(ConfigDocRepository)
    private configDocRepository: ConfigDocRepository,
    private cargoService: CargoService
  ) {
    super()
  }

  async listarDocumentosCompartidosConmigo(
    filtro: FiltroBandejaCompartidosConmigoDto,
    usuarioAuditoria: string
  ) {
    const [rows, count] =
      await this.accesoDocumentoRepositorio.listarDocumentosCompartidosConmigo(
        filtro,
        usuarioAuditoria
      )

    const filasConFormato = rows.map((doc) => {
      const accesoDoc =
        doc.accesoDocumentoList.length > 0 ? doc.accesoDocumentoList[0] : null
      const usuarioCreacion = (accesoDoc?.usuarioCreacion ||
        null) as unknown as Usuario | null
      const item: ItemDocumentoCompartidoDto = {
        id: doc.id,
        cite: doc.resumen.compCite?.cite || '',
        estado: doc.estado,
        asunto: doc.resumen.asunto,
        tipo: doc.plantillaDoc.datosPlantilla.nombre,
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
        clasificacion: doc.resumen.clasificacion,
        fechaCreacion: dayjs(doc.fechaCreacion).format('YYYY-MM-DD'),
      }
      return item
    })

    const resultado: ListaCantidadType<ItemDocumentoCompartidoDto> = [
      filasConFormato,
      count,
    ]
    return resultado
  }

  async obtenerDetalleParaCompartir(
    idDocumento: string,
    participante: ParticipanteAuditoria,
    realizarAccionComo: RealizarAccionComo | undefined,
    usuarioAuditoria: string
  ) {
    const documento =
      await this.accesoDocumentoRepositorio.buscarDocumento(idDocumento)

    if (!documento) {
      throw new NotFoundException('No se encontró el documento solicitado')
    }

    const esMAE = await this.verificarSiEsMAE(
      participante,
      realizarAccionComo,
      'para compartir el documento'
    )

    const {
      sePuedeCompartir,
      soyPropietario,
      puedoCompartirlo,
      puedeCompartirParticipanteDe,
      puedeCompartirParticipanteVia,
      puedeCompartirParticipantePara,
    } = verificaSiPuedoCompartirDocumento(documento, usuarioAuditoria, esMAE)

    if (!sePuedeCompartir) {
      throw new PreconditionFailedException(
        'El documento no puede ser compartido'
      )
    }

    if (!puedoCompartirlo) {
      throw new PreconditionFailedException(
        'No tiene permisos para compartir este documento'
      )
    }

    const usuariosCompartidos =
      await this.accesoDocumentoRepositorio.buscarUsuariosCompartidos(
        idDocumento
      )

    const resultado: DocumentoCompartidoDetalleDto = {
      usuariosCompartidos: usuariosCompartidos.map((usuario) => {
        const accesoDocumento =
          usuario.accesoDocumentoList.length > 0
            ? usuario.accesoDocumentoList[0]
            : null

        const usuarioCreacionInfo =
          accesoDocumento && 'usuarioCreacion' in accesoDocumento
            ? (accesoDocumento.usuarioCreacion as unknown as Usuario)
            : null

        const usuarioCompartidoItem: UsuarioCompartidoItemDto = {
          idUsuario: usuario.id,
          nombre: UtilService.armarNombreCompleto(usuario.persona),
          cargo:
            usuario?.usuarioCargo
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
          fechaExpiracion: accesoDocumento?.fechaExpiracion
            ? dayjs(accesoDocumento.fechaExpiracion).format('YYYY-MM-DD')
            : null,
          genero: usuario.persona.genero || null,
          fechaPermiso: dayjs(accesoDocumento?.fechaCreacion).format(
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
      participantes: agruparParticipantesDeDocumento(
        armarParticipanteItemParaDocumento(documento.participantes)
      ).map((item) => {
        return {
          idUsuario: item.participante.idUsuario,
          cargo: item.participante.subtitulo,
          fechaExpiracion: null,
          genero: item.participante.genero || null,
          nombre: item.participante.titulo,
          tipoParticipante: item.labelAgrupacion.join(', '),
          srcFoto: item.participante.fotoUrl || null,
        }
      }),
      configuracionCompartir: {
        participanteDe: puedeCompartirParticipanteDe,
        participanteVia: puedeCompartirParticipanteVia,
        participantePara: puedeCompartirParticipantePara,
      },
      puedeCompartir: puedoCompartirlo,
      esPropietario: soyPropietario,
    }
    return resultado
  }

  async buscarUsuarios(filtro: FiltrosBuscarUsuariosDto) {
    const [rows, count] =
      await this.accesoDocumentoRepositorio.listarUsuariosParaCompartir({
        filtro: filtro.filtro,
        limite: filtro.limite,
        saltar: filtro.saltar,
      })

    const filasConFormato = rows.map((usuario) => {
      const item: ItemUsuarioCompartirDto = {
        idUsuario: usuario.id,
        nombre: UtilService.armarNombreCompleto(usuario.persona),
        cargo:
          usuario.usuarioCargo
            .map((uCargo) => {
              const nombreCargoAsignado = UtilService.armarNombreCargoAsignado({
                tituloCargo: uCargo.cargo.nombre,
                esInterino:
                  uCargo.tipoAsignacion === ParamTipoAsignacionCargo.INTERINO,
              })
              return nombreCargoAsignado
            })
            .join(' - ') || '',
        genero: usuario.persona.genero || null,
      }
      return item
    })

    const resultado: ListaCantidadType<ItemUsuarioCompartirDto> = [
      filasConFormato,
      count,
    ]
    return resultado
  }

  async crearUsuarioCompartido(
    idDocumento: string,
    datos: CrearUsuarioCompartidoParaDocumentoDto,
    participante: ParticipanteAuditoria,
    realizarAccionComo: RealizarAccionComo | undefined,
    usuarioAuditoria: string
  ) {
    const esMAE = await this.verificarSiEsMAE(
      participante,
      realizarAccionComo,
      'para compartir el documento'
    )

    await this._validarSiPuedoCrearActualizarEliminar(
      idDocumento,
      usuarioAuditoria,
      esMAE
    )

    const accesoDocumentoList: Array<{
      idDocumento: string
      idUsuario: string | null
      idOrganismo: string | null
      compartidoPorAdmin: boolean
      compartidoPorOtroUsuario: boolean
      porClasificacion: boolean
      porParticiparEnDocumento: boolean
      porParticiparEnHojaruta: boolean
      fechaExpiracion: Date | null
    }> = []

    for (const [index, usuarioItem] of datos.usuarios.entries()) {
      // VERIFICA SI EXISTE USUARIO
      const usuarioACompartir =
        await this.accesoDocumentoRepositorio.buscarUsuarioActivo(
          usuarioItem.id
        )
      if (!usuarioACompartir) {
        throw new PreconditionFailedException(
          `No se encontró al usuario al que se desea compartir el documento (registro nro ${index + 1})`
        )
      }

      const fechaExpiracion = usuarioItem.fechaExpiracion
        ? dayjs(usuarioItem.fechaExpiracion, 'YYYY-MM-DD')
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

      accesoDocumentoList.push({
        idDocumento,
        idUsuario: usuarioItem.id,
        idOrganismo: null,
        compartidoPorAdmin: false,
        compartidoPorOtroUsuario: true,
        porClasificacion: false,
        porParticiparEnDocumento: false,
        porParticiparEnHojaruta: false,
        fechaExpiracion: fechaExpiracion ? fechaExpiracion.toDate() : null,
      })
    }

    if (accesoDocumentoList.length === 0) {
      throw new PreconditionFailedException(
        'Debe especificar al menos 1 usuario'
      )
    }

    const op = async (transaction: EntityManager) => {
      const resultado = await this.accesoDocumentoRepositorio.crearEnLote(
        accesoDocumentoList,
        usuarioAuditoria,
        transaction
      )
      return resultado
    }

    return await this.accesoDocumentoRepositorio.runTransaction(op)
  }

  async actualizarUsuarioCompartido(
    idDocumento: string,
    datos: ActualizarUsuarioCompartidoDto,
    participante: ParticipanteAuditoria,
    realizarAccionComo: RealizarAccionComo | undefined,
    usuarioAuditoria: string
  ) {
    const esMAE = await this.verificarSiEsMAE(
      participante,
      realizarAccionComo,
      'para compartir el documento'
    )

    await this._validarSiPuedoCrearActualizarEliminar(
      idDocumento,
      usuarioAuditoria,
      esMAE
    )

    const usuarioACompartir =
      await this.accesoDocumentoRepositorio.buscarUsuarioActivo(datos.idUsuario)

    if (!usuarioACompartir) {
      throw new PreconditionFailedException(
        'No se encontró al usuario al que se desea compartir el documento'
      )
    }

    const fechaExpiracion = datos.fechaExpiracion
      ? dayjs(datos.fechaExpiracion, 'YYYY-MM-DD').endOf('day')
      : null

    if (fechaExpiracion) {
      const fechaActual = dayjs().startOf('day')
      if (fechaExpiracion.isBefore(fechaActual)) {
        throw new PreconditionFailedException(
          `La fecha de expiración debe ser igual o mayor a la actual`
        )
      }
    }

    await this.accesoDocumentoRepositorio.cambiarFechaExpiracion(
      idDocumento,
      usuarioACompartir.id,
      {
        fechaExpiracion: datos.fechaExpiracion
          ? dayjs(datos.fechaExpiracion, 'YYYY-MM-DD').toDate()
          : null,
      },
      usuarioAuditoria
    )

    const resultado = {
      nombreUsuario: UtilService.armarNombreCompleto(usuarioACompartir.persona), // nombre del usuario al que se le compartió el documento
    }
    return resultado
  }

  async actualizarConfigPermisoCompartido(
    idDocumento: string,
    datos: ActualizarConfigPermisoCompartidoDto,
    usuarioAuditoria: string
  ) {
    const documento =
      await this.accesoDocumentoRepositorio.buscarDocumento(idDocumento)

    if (!documento) {
      throw new NotFoundException('No se encontró el documento solicitado')
    }

    const propietario = documento.participantes.find((part) => {
      return part.tipoParticipacion === ParamTipoParticipacionDoc.PROPIETARIO
    })

    if (propietario?.idUsuario !== usuarioAuditoria) {
      throw new PreconditionFailedException(
        'Solo los propietarios del documento pueden realizar esta acción'
      )
    }

    await this.configDocRepository.actualizarConfiguracion(
      idDocumento,
      {
        permisoParaCompartir: {
          participanteDe: datos.participanteDe,
          participanteVia: datos.participanteVia,
          participantePara: datos.participantePara,
        },
      },
      usuarioAuditoria
    )
  }

  async eliminarUsuarioCompartido(
    idDocumento: string,
    datos: EliminarUsuarioCompartidoDto,
    participante: ParticipanteAuditoria,
    realizarAccionComo: RealizarAccionComo | undefined,
    usuarioAuditoria: string
  ) {
    const esMAE = await this.verificarSiEsMAE(
      participante,
      realizarAccionComo,
      'para quitar acceso al documento'
    )
    await this._validarSiPuedoCrearActualizarEliminar(
      idDocumento,
      usuarioAuditoria,
      esMAE
    )
    const usuarioACompartir =
      await this.accesoDocumentoRepositorio.buscarUsuarioActivo(datos.idUsuario)

    if (!usuarioACompartir) {
      throw new PreconditionFailedException(
        'No se encontró al usuario al que se desea compartir el documento'
      )
    }

    await this.accesoDocumentoRepositorio.eliminar(
      idDocumento,
      usuarioACompartir.id
    )

    const resultado = {
      nombreUsuario: UtilService.armarNombreCompleto(usuarioACompartir.persona), // nombre del usuario al que se le compartió el documento
    }
    return resultado
  }

  async eliminarTodosUsuariosCompartidos(
    idDocumento: string,
    participante: ParticipanteAuditoria,
    realizarAccionComo: RealizarAccionComo | undefined,
    usuarioAuditoria: string
  ) {
    const esMAE = await this.verificarSiEsMAE(
      participante,
      realizarAccionComo,
      'para quitar todos los accesos al documento'
    )
    await this._validarSiPuedoCrearActualizarEliminar(
      idDocumento,
      usuarioAuditoria,
      esMAE
    )
    return await this.accesoDocumentoRepositorio.eliminar(idDocumento, null)
  }

  async existeDocumentoCompartido(
    idDocumento: string,
    idUsuario: string
  ): Promise<boolean> {
    const docCompartido =
      await this.accesoDocumentoRepositorio.buscarDocumentoCompartido(
        idDocumento,
        idUsuario
      )

    if (!docCompartido) {
      return false
    }

    const fechaExpiracion = docCompartido.fechaExpiracion
      ? dayjs(docCompartido.fechaExpiracion)
      : null

    if (!fechaExpiracion) {
      return true
    }

    const fechaActual = dayjs()
    const accesoVigente = fechaExpiracion.isAfter(fechaActual)
    return accesoVigente
  }

  private async _validarSiPuedoCrearActualizarEliminar(
    idDocumento: string,
    usuarioAuditoria: string,
    esMAE = false
  ) {
    const documento =
      await this.accesoDocumentoRepositorio.buscarDocumento(idDocumento)

    if (!documento) {
      throw new NotFoundException('No se encontró el documento solicitado')
    }

    const { puedoCompartirlo } = verificaSiPuedoCompartirDocumento(
      documento,
      usuarioAuditoria,
      esMAE
    )
    if (!puedoCompartirlo) {
      throw new PreconditionFailedException(
        'No tiene permisos para compartir este documento'
      )
    }
  }

  private async verificarSiEsMAE(
    participante: ParticipanteAuditoria,
    realizarAccionComo: RealizarAccionComo | undefined,
    mensaje: string
  ) {
    // Obtenemos id_cargo actual en la sesión
    const { idTipoParticipante: idCargo } = this.obtenerParticipanteAuditoria(
      mensaje,
      participante,
      realizarAccionComo
    )

    // Obtener el cargo y verificar si el tipo del cargo corresponde a la MAE

    const cargo = await this.cargoService.obtenerCargoPorId(idCargo)
    if (!cargo) {
      throw new PreconditionFailedException(Messages.CARGO_NOT_FOUND)
    }
    return cargo.tipo === ParamTipoCargo.MAE
  }
}
