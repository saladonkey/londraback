import {
  forwardRef,
  Inject,
  Injectable,
  NotFoundException,
  PreconditionFailedException,
} from '@nestjs/common'
import { FiltroListaDestinatariosDto } from '../dto'
import { EntityManager } from 'typeorm'
import { Messages } from '../../../../common/constants/response-messages'
import {
  ParamBandeja,
  ParamTipoParticipacionDoc,
  ParamTipoParticipanteHR,
} from '../../../../common/constants/parametro.enum'
import { DerivacionService } from '../../../correspondencia/derivaciones/service'
import { CargoEstado, UsuarioCargoEstado } from '../../cargos/constant'
import { EstadoDocumento } from '../../../correspondencia/documentos/constant'
import { ESTADO_DOCUMENTOS_PENDIENTES_HOJA_RUTA_TRANSFERENCIA } from '../constant'
import { UtilService } from '../../../../common/lib/util.service'
import { TransferenciasRepository } from '../repository/transferencias.repository'
import { DocumentoService } from '../../../correspondencia/documentos/service'
import {
  MENSAJE_HOJA_RUTA_SIN_CITE,
  ProveidosFijos,
  USUARIO_SISTEMA,
} from '../../../../common/constants'
import { RevisionDocService } from '../../../correspondencia/revisiones-doc/service'
import {
  EstadoHojaRutaDocumento,
  EstadoParticipanteHojaRuta,
} from '../../../correspondencia/hojas-ruta/constant'
import { BaseService } from '../../../../common/base'
import { BandejaHojaRutaService } from '../../../correspondencia/bandeja-hojas-ruta/service'
import {
  HojaRutaService,
  ParticipanteHojaRutaService,
} from '../../../correspondencia/hojas-ruta/service'
import { UsuarioExtendidoService } from '../../../../core/usuario/service/usuarioExtendido.service'
import { FiltroHojasRutaDto } from '../../../correspondencia/hojas-ruta/dto'
import {
  ListaCantidadType,
  DatosParticipanteType,
  ParticipanteAuditoria,
} from '../../../../common/dto/abstract-controller.dto'
import { TransferirHojaRutaDto } from '../dto'
import { IdRolEnum } from '../../../../core/authorization/rol.enum'
import dayjs from 'dayjs'
import { TareasHojaRutaEnum } from '../../../correspondencia/hojas-ruta/types'
import { EstadoRevision } from '../../../correspondencia/revisiones-doc/contant'

@Injectable()
export class TransferenciaService extends BaseService {
  constructor(
    @Inject(forwardRef(() => BandejaHojaRutaService))
    private bandejaHojaRutaServicio: BandejaHojaRutaService,
    private hojaRutaServicio: HojaRutaService,
    private usuarioExtendidoServicio: UsuarioExtendidoService,
    private derivacionServicio: DerivacionService,

    @Inject(TransferenciasRepository)
    private transferenciasRepository: TransferenciasRepository,
    private documentoServicio: DocumentoService,
    private revisionDocServicio: RevisionDocService,
    private participanteHojaRutaServicio: ParticipanteHojaRutaService
  ) {
    super()
  }

  async listarHojasRutaPorUsuario(
    idUsuario: string,
    filtro: FiltroHojasRutaDto
  ) {
    const participante = await this.obtenerParticipanteFuncionario(idUsuario)
    if (!participante) return [[], 0] as ListaCantidadType<unknown>

    return await this.bandejaHojaRutaServicio.listarHojasRutaPendientes(
      filtro,
      participante,
      idUsuario
    )
  }

  private async obtenerParticipanteFuncionario(
    idUsuario: string
  ): Promise<ParticipanteAuditoria | null> {
    const datosUsuario =
      await this.transferenciasRepository.infoFuncionario(idUsuario)

    if (!datosUsuario) return null

    const datosParticipante: DatosParticipanteType[] =
      datosUsuario.usuarioCargo.map((uCargo) => ({
        tipo: ParamTipoParticipanteHR.CARGO,
        idTipo: uCargo.cargo.id,
        nombreTipo: uCargo.cargo.nombre,
        regional: uCargo.cargo.organismo.organismoRegional.regional.id,
        organismo: uCargo.cargo.organismo.id,
        tipoAsignacionCargo: uCargo.tipoAsignacion,
      }))

    return {
      tipo: ParamTipoParticipanteHR.CARGO,
      datosParticipante: datosParticipante,
    }
  }

  async listarDestinatariosPorRol(idRol: FiltroListaDestinatariosDto) {
    const usuarios =
      await this.usuarioExtendidoServicio.obtenerParticipantePorRol(idRol)
    return usuarios
  }

  async transferirHojaRuta(
    datos: TransferirHojaRutaDto,
    usuarioAuditoria: string
  ) {
    if (datos.usuarioDestino.idUsuario === datos.usuarioPropietario.idUsuario) {
      throw new PreconditionFailedException(
        'No se puede transferir las hojas de ruta al mismo usuario.'
      )
    }

    if (datos.usuarioPropietario.idRol !== datos.usuarioDestino.idRol) {
      throw new PreconditionFailedException(
        'Solo se pueden transferir solicitudes a un usuario con el mismo rol.'
      )
    }

    const { participantePropietario, usuarioActual } =
      await this.obtenerParticipantePropietario(
        datos.usuarioPropietario.idRol,
        datos.usuarioPropietario.idUsuario
      )

    const usuarioDestino =
      await this.usuarioExtendidoServicio.buscarUsuarioInternoPorId(
        datos.usuarioDestino.idUsuario
      )

    if (!usuarioDestino) {
      throw new PreconditionFailedException(
        `El usuario al que se desea transferir la hoja de ruta no existe o no contiene un estado valido.`
      )
    }

    const rolUsuarioDestino = usuarioDestino.usuarioRol.find(
      (rol) => rol.idRol === datos.usuarioDestino.idRol
    )
    if (!rolUsuarioDestino) {
      throw new PreconditionFailedException(
        `El usuario al que se desea transferir la hoja de ruta no tiene el rol especificado.`
      )
    }

    let idTipoDestino: string | undefined
    let nombreTipoDestino: string | undefined
    switch (datos.usuarioDestino.idRol) {
      case IdRolEnum.FUNCIONARIO: {
        const cargoDestino = usuarioDestino.usuarioCargo.find(
          (cargo) =>
            datos.usuarioDestino.idCargo === cargo.cargo.id &&
            cargo.estado === UsuarioCargoEstado.ACTIVO &&
            cargo.cargo.estado === CargoEstado.ACTIVO
        )

        if (cargoDestino && cargoDestino.fechaInicio && cargoDestino.fechaFin) {
          if (dayjs(cargoDestino.fechaFin).isBefore(dayjs())) {
            throw new PreconditionFailedException(
              'El cargo al que se le desea transferir la hoja de ruta no se encuentra activo.'
            )
          }
        }

        idTipoDestino = cargoDestino?.cargo.id
        nombreTipoDestino = cargoDestino?.cargo.nombre
        break
      }
      case IdRolEnum.VENTANILLA: {
        const ventanillaDestino = usuarioDestino.usuarioVentanillaList.find(
          (ventanilla) => ventanilla.estado === UsuarioCargoEstado.ACTIVO
        )?.ventanilla

        idTipoDestino = ventanillaDestino?.id
        nombreTipoDestino = ventanillaDestino?.nombre
        break
      }
      case IdRolEnum.GESTOR_CORRESPONDENCIA: {
        const gestorDestino = usuarioDestino.usuarioGestorList.find(
          (gestor) => gestor.estado === UsuarioCargoEstado.ACTIVO
        )?.gestorCorrespondencia

        idTipoDestino = gestorDestino?.id
        nombreTipoDestino = gestorDestino?.nombre
        break
      }
      default:
        throw new PreconditionFailedException(
          'El rol para la transferencia del usuario destino no es valido.'
        )
    }

    if (!participantePropietario || !idTipoDestino) {
      throw new PreconditionFailedException(
        'No se pudo encontrar la información del usuario propietario.'
      )
    }

    const op = async (transaction: EntityManager) => {
      let totalDocumentosFinalizados = 0
      let hojasDeRutaTransferidas = 0
      let hojaDeRutaEstaConUsuario = false
      const citesHojasRutaConUsuario: string[] = []

      for (const idHojaRuta of datos.idsHojasRuta) {
        const hojaRuta =
          await this.hojaRutaServicio.obtenerDetallePorParticipante(
            idHojaRuta,
            {
              tipo: participantePropietario.tipo,
              ids: participantePropietario.datosParticipante.map(
                (part) => part.idTipo
              ),
            },
            usuarioActual.id,
            transaction
          )

        if (!hojaRuta) {
          throw new NotFoundException(Messages.HOJA_RUTA_NOT_FOUND)
        }

        const documentosAsociadosAHojaDeRuta = hojaRuta.hojaRutaDocList.filter(
          (hrDoc) => hrDoc.estado !== EstadoHojaRutaDocumento.INACTIVO
        )

        const pendientesHojaRuta = documentosAsociadosAHojaDeRuta.filter(
          (item) =>
            ESTADO_DOCUMENTOS_PENDIENTES_HOJA_RUTA_TRANSFERENCIA.includes(
              item.documento.estado as EstadoDocumento
            )
        )

        if (pendientesHojaRuta.length > 0) {
          for (const pendiente of pendientesHojaRuta) {
            totalDocumentosFinalizados++
            await this.finalizarProcesoRevisionDocumento(
              pendiente.documento.id,
              ProveidosFijos.DOCUMENTO_ENVIO_CANCELADO_POR_EL_SISTEMA,
              usuarioAuditoria,
              transaction
            )
          }
        }

        const participanteActual = hojaRuta.participantes.find(
          (item) =>
            item.idUsuario === usuarioActual.id &&
            item.tipoParticipante === participantePropietario.tipo
        )

        if (participanteActual?.estaConmigo) {
          hojaDeRutaEstaConUsuario = true
          hojasDeRutaTransferidas++
          citesHojasRutaConUsuario.push(
            hojaRuta.cite?.cite || MENSAJE_HOJA_RUTA_SIN_CITE
          )
          await this.derivacionServicio.transferirHojaRuta(
            idHojaRuta,
            usuarioActual.id,
            {
              idUsuario: datos.usuarioDestino.idUsuario,
              tipo: participantePropietario.tipo,
              nombreUsuario: UtilService.armarNombreCompleto(
                usuarioDestino.persona
              ),
              nombreTipo: nombreTipoDestino || '',
              esCargoInterino: false,
              idTipo: idTipoDestino,
            },
            false,
            usuarioAuditoria,
            transaction
          )
        }
      }
      return {
        totalDocumentosFinalizados,
        hojasDeRutaTransferidas,
        hojaDeRutaEstaConUsuario,
        citesHojasRutaConUsuario,
      }
    }

    return this.hojaRutaServicio.runTransaction(op)
  }

  async finalizarProcesoRevisionDocumento(
    idDocumento: string,
    observacion: string,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const documento =
      await this.documentoServicio.obtenerDocumentoPorIdParaFinalizarProcesoDeRevision(
        idDocumento,
        transaction
      )

    if (!documento) {
      throw new NotFoundException(Messages.DOCUMENTO_NOT_FOUND)
    }

    if (
      documento.estado !== EstadoDocumento.EN_REVISION &&
      documento.estado !== EstadoDocumento.PENDIENTE_ASOCIACION
    ) {
      throw new PreconditionFailedException(Messages.DOCUMENTO_REVISADO)
    }

    // BUSCAMOS LOS PARTICIPANTE DEL DOCUMENTO
    const participantesDoc: {
      idUsuario: string
      idCargo: string | null
    }[] = []
    const participantePropietario = documento.participantes.find(
      (item) => item.tipoParticipacion === ParamTipoParticipacionDoc.PROPIETARIO
    )

    for (const participante of documento.participantes) {
      if (
        participante.tipoParticipacion ===
          ParamTipoParticipacionDoc.PROPIETARIO ||
        participante.tipoParticipacion ===
          ParamTipoParticipacionDoc.PARA_ASOCIACION ||
        participante.tipoParticipacion === ParamTipoParticipacionDoc.SISTEMA
      )
        continue
      participantesDoc.push(participante)
    }

    const op = async (transaction: EntityManager) => {
      // VERIFICAMOS LA BANDEJA DE LOS PARTICIPANTES
      for (const participante of participantesDoc) {
        const participanteHojaRuta =
          documento.hojaRutaDoc.hojaRuta.participantes.find(
            (item) =>
              item.idUsuario === participante.idUsuario &&
              item.idTipoParticipante &&
              item.idTipoParticipante === participante.idCargo &&
              item.tipoParticipante === ParamTipoParticipanteHR.CARGO
          )
        if (!participanteHojaRuta) continue

        const documentosEnLosQueParticipe =
          participanteHojaRuta.documentosEnLosQueParticipe?.filter(
            (item) => item !== idDocumento
          ) || []

        const { inactivarParticipante, participeEnHR } =
          this.participanteHojaRutaServicio.verificarSiParticipeEnHojaDeRuta(
            documentosEnLosQueParticipe,
            participanteHojaRuta
          )

        // SOLO SE INACTIVA CUANDO NO PARTICIPE EN LA HOJA DE RUTA Y SI NO PARTICIPE EN MAS DE UN DOCUMENTO
        const modificarEstadoParticipante =
          participante.idUsuario !== participantePropietario?.idUsuario &&
          inactivarParticipante &&
          !participanteHojaRuta.estaConmigo

        await this.participanteHojaRutaServicio.actualizarParticipanteHojaRuta(
          participanteHojaRuta?.id,
          {
            estado: modificarEstadoParticipante
              ? EstadoParticipanteHojaRuta.INACTIVO
              : EstadoParticipanteHojaRuta.ACTIVO,
            bandeja:
              participanteHojaRuta.estaConmigo ||
              participante.idUsuario === participantePropietario?.idUsuario
                ? ParamBandeja.HOJAS_RUTA_PENDIENTES
                : ParamBandeja.HOJAS_RUTA_ATENDIDAS,
            participeEnHojaRuta: participeEnHR,
            tareasHojaRuta: {
              documentosEnRevision:
                participanteHojaRuta.tareasHojaRuta?.documentosEnRevision?.filter(
                  (doc) => doc !== idDocumento
                ) || [],
              pendientes:
                participante.idUsuario === participantePropietario?.idUsuario
                  ? [
                      {
                        tarea:
                          documento.estado ===
                          EstadoDocumento.PENDIENTE_ASOCIACION
                            ? TareasHojaRutaEnum.REVISAR_DOCUMENTO_RECHAZADO
                            : TareasHojaRutaEnum.REVISAR_DOCUMENTO_OBSERVADO,
                        idDocumento: documento.id,
                        usuario: {
                          idUsuario: USUARIO_SISTEMA,
                          nombrePersona: 'Usuario Sistema',
                          nombreParticipante: '-',
                          idTipoParticipante: USUARIO_SISTEMA,
                          tipoParticipante: '-',
                          fechaAsignacion: dayjs().toDate(),
                        },
                      },
                    ]
                  : participanteHojaRuta.tareasHojaRuta?.pendientes.filter(
                      (item) => item.idDocumento !== idDocumento
                    ) || [],
              ultimaTareaCompletada:
                participanteHojaRuta.tareasHojaRuta?.ultimaTareaCompletada ||
                null,
            },
            documentosEnLosQueParticipe:
              participante.idUsuario === participantePropietario?.idUsuario
                ? participanteHojaRuta.documentosEnLosQueParticipe
                : documentosEnLosQueParticipe,
          },
          usuarioAuditoria,
          transaction
        )
      }

      const revisionesDocActual =
        await this.revisionDocServicio.listarRevisionesPorDocumento(
          idDocumento,
          documento.revisionDoc?.cicloActual || 1,
          transaction
        )

      if (revisionesDocActual.length > 0) {
        // MARCAMOS LA REVISIÓN DE LOS USUARIOS QUE SE QUEDARON EN PENDIENTE
        const revisionesPendientes = revisionesDocActual.filter(
          (part) =>
            part.participanteDoc.idUsuario !==
              participantePropietario?.idUsuario &&
            part.estado === EstadoRevision.PENDIENTE
        )
        for (const participante of revisionesPendientes) {
          await this.revisionDocServicio.actualizarRevision(
            participante.id,
            {
              estado: EstadoRevision.OBSERVADO,
              fechaRevision: dayjs().toDate(),
            },
            usuarioAuditoria,
            transaction
          )
        }
      }

      // REGISTRAMOS UN PARTICIPANTE DOCUMENTO (SISTEMA)
      const participante = await this.documentoServicio.crearParticipanteDoc(
        {
          tipoParticipacion: ParamTipoParticipacionDoc.SISTEMA,
          ordenParticipacion: 1,
          idUsuario: USUARIO_SISTEMA,
          idCargo: null,
          participanteInterino: null,
          idDocumento: idDocumento,
          bandeja: ParamBandeja.DOCUMENTOS_ATENDIDOS,
        },
        usuarioAuditoria,
        transaction
      )

      const revision = await this.revisionDocServicio.crearRevision(
        {
          ordenParticipacion: 1,
          nroCiclo: documento.revisionDoc?.cicloActual || 1,
          idParticipanteDoc: participante.id,
          idRevisionDoc: documento.revisionDoc?.id,
          idDocumento: idDocumento,
        },
        usuarioAuditoria,
        transaction
      )

      // OBSERVAMOS EL DOCUMENTO
      const observaciones: Record<string, string> = {}
      observaciones['general'] = observacion

      await this.revisionDocServicio.registrarObservacion(
        revision.idRevision,
        observaciones,
        usuarioAuditoria,
        transaction
      )

      await this.documentoServicio.actualizarDocumento(
        documento.id,
        {
          estado: EstadoDocumento.OBSERVADO,
        },
        usuarioAuditoria,
        transaction
      )
    }

    return transaction
      ? await op(transaction)
      : await this.hojaRutaServicio.runTransaction(op)
  }

  private async obtenerParticipantePropietario(
    idRol: string,
    idUsuario: string
  ) {
    let participantePropietario: ParticipanteAuditoria | undefined

    const usuarioActual =
      await this.usuarioExtendidoServicio.buscarUsuarioInternoPorId(idUsuario)

    if (!usuarioActual) {
      throw new PreconditionFailedException(Messages.USER_NOT_FOUND)
    }

    switch (idRol) {
      case IdRolEnum.FUNCIONARIO: {
        const cargosUsuario =
          await this.usuarioExtendidoServicio.buscarTodosCargosUsuario(
            idUsuario
          )

        const datosParticipante: DatosParticipanteType[] = cargosUsuario.map(
          (uCargo) => ({
            tipo: ParamTipoParticipanteHR.CARGO,
            idTipo: uCargo.cargo.id,
            nombreTipo: uCargo.cargo.nombre,
            tipoAsignacionCargo: uCargo.tipoAsignacion,
          })
        )

        participantePropietario = {
          tipo: ParamTipoParticipanteHR.CARGO,
          datosParticipante,
        }
        break
      }
      case IdRolEnum.VENTANILLA: {
        const datos: DatosParticipanteType[] =
          usuarioActual?.usuarioVentanillaList.map((item) => ({
            tipo: ParamTipoParticipanteHR.VENTANILLA,
            idTipo: item.ventanilla.id,
            nombreTipo: item.ventanilla.nombre,
          })) || []

        participantePropietario = {
          tipo: ParamTipoParticipanteHR.VENTANILLA,
          datosParticipante: datos,
        }
        break
      }
      case IdRolEnum.GESTOR_CORRESPONDENCIA: {
        const datos: DatosParticipanteType[] =
          usuarioActual?.usuarioGestorList.map((item) => ({
            tipo: ParamTipoParticipanteHR.GESTOR_CORRESPONDENCIA,
            idTipo: item.gestorCorrespondencia.id,
            nombreTipo: item.gestorCorrespondencia.nombre,
          })) || []

        participantePropietario = {
          tipo: ParamTipoParticipanteHR.GESTOR_CORRESPONDENCIA,
          datosParticipante: datos,
        }
        break
      }
      default:
        throw new PreconditionFailedException(
          'El rol para la transferencia no es valido.'
        )
    }

    return { participantePropietario, usuarioActual }
  }
}
