import {
  Inject,
  Injectable,
  NotFoundException,
  PreconditionFailedException,
} from '@nestjs/common'
import { BaseService } from '../../../../common/base'
import { EntityManager } from 'typeorm'
import { HojaRutaService } from './hoja-ruta.service'
import {
  ParamBandeja,
  ParamTipoParticipanteHR,
} from '../../../../common/constants/parametro.enum'
import { Messages } from '../../../../common/constants/response-messages'
import { ParticipanteHojaRutaRepository } from '../repository'
import { EstadoParticipanteHojaRuta } from '../constant'
import {
  CrearParticipanteHojaRutaDto,
  FiltroActualizarBandejaHrDto,
} from '../dto'
import {
  ParticipanteDerivacionJSON,
  TareasCompletadasEnum,
  TareasHojaRutaType,
} from '../types'
import { ParticipanteHojaRuta } from '../entity'
import { UtilService } from '../../../../common/lib/util.service'
import { ConsultaUsuarioInternoService } from '../../../admin/usuarios-internos/service'
import { UsuarioExtendidoService } from '../../../../core/usuario/service/usuarioExtendido.service'
import { SolicitudExternaEntradaService } from '../../documentos/service'

@Injectable()
export class ParticipanteHojaRutaService extends BaseService {
  constructor(
    @Inject(ParticipanteHojaRutaRepository)
    private participanteHojaRutaRepositorio: ParticipanteHojaRutaRepository,
    private hojaRutaServicio: HojaRutaService,
    private usuarioConsultaServicio: ConsultaUsuarioInternoService,
    private usuarioExtendidoServicio: UsuarioExtendidoService,
    private solicitudExternaEntradServicio: SolicitudExternaEntradaService
  ) {
    super()
  }

  async buscarParticipanteQueTieneHojaRuta(
    idHojaRuta: string,
    transaction?: EntityManager
  ) {
    return await this.participanteHojaRutaRepositorio.participanteQueTieneHojaRuta(
      idHojaRuta,
      transaction
    )
  }

  async buscarEtiquetasPorParticipante(
    consulta: {
      idParticipanteHR: string
      idHojaRuta: string
    },
    transaction?: EntityManager
  ) {
    return await this.participanteHojaRutaRepositorio.buscarEtiquetasPorParticipante(
      consulta,
      transaction
    )
  }

  async crearParticipanteHojaRuta(
    datos: CrearParticipanteHojaRutaDto,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    return await this.participanteHojaRutaRepositorio.crear(
      {
        ...datos,
        tareasHojaRuta: datos.tareasHR,
      },
      usuarioAuditoria,
      transaction
    )
  }

  /**
   * Función para actualizar los participantes en una derivación de hoja de ruta, se actualiza la bandeja del participante actual y se crea o actualiza al nuevo participante
   * @param idHojaRuta
   * @param esExterna
   * @param idUsuarioHojaRuta
   * @param nuevoParticipante
   * @param usuarioAuditoria
   * @param transaction
   */
  async actualizarCrearParticipanteHojaRutaDerivacion(
    idHojaRuta: string,
    esExterna: boolean,
    idUsuarioHojaRuta: string, // ID del usuario que tiene la hoja de ruta
    nuevoParticipante: ParticipanteDerivacionJSON,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const op = async (transaction: EntityManager) => {
      const participanteConHR =
        await this.participanteHojaRutaRepositorio.participanteQueTieneHojaRuta(
          idHojaRuta,
          transaction
        )

      if (!participanteConHR) {
        throw new PreconditionFailedException('No se encontró participante')
      }

      if (
        participanteConHR.idUsuario &&
        participanteConHR.idUsuario !== idUsuarioHojaRuta &&
        !participanteConHR.estaConmigo
      ) {
        throw new PreconditionFailedException(
          'La hoja de ruta ya no se encuentra en su bandeja'
        )
      }

      const actualizarUsuarioAnterior =
        await this.participanteHojaRutaRepositorio.actualizarParticipante(
          participanteConHR.id,
          {
            estaConmigo: false,
            bandeja: ParamBandeja.HOJAS_RUTA_ATENDIDAS,
            tareasHojaRuta: {
              pendientes: [],
              documentosEnRevision: [],
              ultimaTareaCompletada:
                participanteConHR.documentosEnLosQueParticipe &&
                participanteConHR.documentosEnLosQueParticipe?.length > 0
                  ? TareasCompletadasEnum.GENERE_DOCUMENTO
                  : null,
            },
            derivadoA: {
              fechaDerivacion: nuevoParticipante.fechaDerivacion,
              proveido: nuevoParticipante.proveido,
              tiempoAtencion: nuevoParticipante.tiempoAtencion,
              prioridad: nuevoParticipante.prioridad,
              participante: {
                idUsuario: nuevoParticipante.participante.idUsuario,
                titulo: nuevoParticipante.participante.titulo,
                tipo: nuevoParticipante.participante.tipo,
                idTipo: nuevoParticipante.participante.idTipo,
                cargoInterino: nuevoParticipante.participante.cargoInterino,
                nombrePersona: nuevoParticipante.participante.nombrePersona,
                fotoPerfil: nuevoParticipante.participante.fotoPerfil,
                genero: nuevoParticipante.participante.genero,
                fechaAsignacion: nuevoParticipante.fechaDerivacion,
                proveido: nuevoParticipante.proveido,
              },
            },
          },
          usuarioAuditoria,
          transaction
        )

      const buscarParticipacionUsuario = await this.buscarParticipanteHojaRuta(
        idHojaRuta,
        {
          tipo: nuevoParticipante.participante.tipo,
          idTipo: nuevoParticipante.participante.idTipo,
          idUsuario: nuevoParticipante.participante.idUsuario,
        },
        transaction
      )

      const {
        valorNombreParticipante,
        nombreUsuarioAtencion,
        valorGeneroParticipante,
        valorFotoPerfilParticipante,
      } = await this.obtenerNombreParticipanteHojaRuta(
        participanteConHR.tipoParticipante,
        participanteConHR,
        usuarioAuditoria,
        transaction
      )

      const valorDerivadoPor: ParticipanteDerivacionJSON = {
        fechaDerivacion: nuevoParticipante.fechaDerivacion,
        proveido: nuevoParticipante.proveido,
        tiempoAtencion: nuevoParticipante.tiempoAtencion,
        prioridad: nuevoParticipante.prioridad,
        participante: {
          idUsuario: idUsuarioHojaRuta,
          titulo: valorNombreParticipante,
          tipo: participanteConHR.tipoParticipante,
          idTipo: participanteConHR.idTipoParticipante,
          cargoInterino:
            typeof participanteConHR.participanteInterino === 'boolean'
              ? participanteConHR.participanteInterino
              : undefined,
          nombrePersona: nombreUsuarioAtencion,
          fotoPerfil: valorFotoPerfilParticipante,
          genero: valorGeneroParticipante,
          fechaAsignacion: nuevoParticipante.fechaDerivacion,
          proveido: nuevoParticipante.proveido,
        },
      }

      // ACTUALIZAMOS AL PARTICIPANTE QUE TIENE LA HOJA DE RUTA
      await this.hojaRutaServicio.actualizarHojaRuta(
        idHojaRuta,
        {
          estaCon: nuevoParticipante.participante,
        },
        usuarioAuditoria,
        transaction
      )

      if (esExterna) {
        const solicitudExternaEntrada =
          await this.solicitudExternaEntradServicio.buscarPorIdHojaRuta(
            idHojaRuta
          )

        if (solicitudExternaEntrada) {
          await this.solicitudExternaEntradServicio.actualizarSolicitudExternaEntrada(
            solicitudExternaEntrada.id,
            {
              estaCon: nuevoParticipante.participante,
            },
            usuarioAuditoria,
            transaction
          )
        }
      }

      if (!buscarParticipacionUsuario) {
        const resultNuevoParticipante = await this.crearParticipanteHojaRuta(
          {
            tipoParticipante: nuevoParticipante.participante.tipo,
            idTipoParticipante: nuevoParticipante.participante.idTipo,
            participanteInterino: nuevoParticipante.participante.cargoInterino,
            estaConmigo: nuevoParticipante.estaConmigo || false,
            bandeja: ParamBandeja.HOJAS_RUTA_PENDIENTES,
            idHojaRuta: idHojaRuta,
            idUsuario:
              nuevoParticipante.participante.tipo ===
                ParamTipoParticipanteHR.VENTANILLA ||
              nuevoParticipante.participante.tipo ===
                ParamTipoParticipanteHR.GESTOR_CORRESPONDENCIA
                ? null
                : nuevoParticipante.participante.idUsuario,
            tareasHR: {
              pendientes: nuevoParticipante.tareasPendientes || [],
              ultimaTareaCompletada: null,
              documentosEnRevision: [],
            },
            participeEnHojaRuta: nuevoParticipante.estaConmigo || false,
            derivadoPor: valorDerivadoPor,
            documentosEnLosQueParticipe: [],
            derivacionAutomaticaConfigurada: false,
          },
          usuarioAuditoria,
          transaction
        )

        return {
          nuevoParticipante: resultNuevoParticipante,
          usuarioAnterior: actualizarUsuarioAnterior,
        }
      } else {
        const actualizarParticipante =
          await this.participanteHojaRutaRepositorio.actualizarParticipante(
            buscarParticipacionUsuario.id,
            {
              estaConmigo: true,
              bandeja: ParamBandeja.HOJAS_RUTA_PENDIENTES,
              participeEnHojaRuta: true,
              tareasHojaRuta: {
                documentosEnRevision: [],
                pendientes: [
                  ...(nuevoParticipante.tareasPendientes || []),
                  ...(buscarParticipacionUsuario.tareasHojaRuta?.pendientes ||
                    []),
                ],
                ultimaTareaCompletada:
                  buscarParticipacionUsuario.tareasHojaRuta
                    ?.ultimaTareaCompletada || null,
              },
              derivadoPor: valorDerivadoPor,
              estado: EstadoParticipanteHojaRuta.ACTIVO,
              derivacionAutomaticaConfigurada: false,
            },
            usuarioAuditoria,
            transaction
          )

        return {
          nuevoParticipante: actualizarParticipante,
          usuarioAnterior: actualizarUsuarioAnterior,
        }
      }
    }
    return transaction
      ? await op(transaction)
      : await this.participanteHojaRutaRepositorio.runTransaction(op)
  }

  /**
   * Actualiza la participación del participante (documento) en una hoja de ruta
   * @param datos Participante a actualizar
   * @param filtroActualizarBandeja Filtro para actualizar la bandeja
   * @param usuarioAuditoria Usuario que realiza la acción
   * @param transaction
   */
  async actualizarCrearBandejaParticipanteHRDocumento(
    datos: {
      bandeja: ParamBandeja
      estaConmigo: boolean
      participeEnHR?: boolean // INDICA SI EL USUARIO PARTICIPA EN LA REVISIÓN DE UN DOC O SI TIENE LA HOJA DE RUTA
      tareasHR?: TareasHojaRutaType
      idDocumentoTareaCompletado?: string
      estadoParticipanteHR?: EstadoParticipanteHojaRuta
      documentosEnLosQueParticipe?: string[]
      idDocumentoNoParticipe?: string
      derivacionAutomaticaConfigurada: boolean
    },
    filtroActualizarBandeja: FiltroActualizarBandejaHrDto,
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    const op = async (transaction: EntityManager) => {
      const buscarParticipanteHojaRuta = await this.buscarParticipanteHojaRuta(
        filtroActualizarBandeja.idHojaRuta,
        {
          tipo: filtroActualizarBandeja.tipoParticipante,
          idTipo: filtroActualizarBandeja.idTipoParticipante,
          idUsuario: filtroActualizarBandeja.idUsuario,
        },
        transaction
      )

      if (!buscarParticipanteHojaRuta) {
        return await this.crearParticipanteHojaRuta(
          {
            tipoParticipante: filtroActualizarBandeja.tipoParticipante,
            idTipoParticipante: filtroActualizarBandeja.idTipoParticipante,
            participanteInterino: filtroActualizarBandeja.participanteInterino,
            estaConmigo: datos.estaConmigo,
            bandeja: datos.bandeja,
            idHojaRuta: filtroActualizarBandeja.idHojaRuta,
            idUsuario: filtroActualizarBandeja.idUsuario,
            tareasHR: datos.tareasHR ?? null,
            participeEnHojaRuta: datos.participeEnHR || false,
            documentosEnLosQueParticipe:
              datos.documentosEnLosQueParticipe || [],
            derivacionAutomaticaConfigurada:
              datos.derivacionAutomaticaConfigurada,
          },
          usuarioAuditoria,
          transaction
        )
      } else {
        const tareasActuales =
          buscarParticipanteHojaRuta.tareasHojaRuta?.pendientes

        // eliminamos el documento de la lista de tareas pendientes
        const tareasHojaRuta = tareasActuales?.filter(
          (item) => item.idDocumento !== datos.idDocumentoTareaCompletado
        )

        // SI TODAVÍA TIENE TAREAS PENDIENTES, NO SE CAMBIA LA BANDEJA
        if (tareasHojaRuta && tareasHojaRuta?.length > 0) {
          datos.bandeja = ParamBandeja.HOJAS_RUTA_PENDIENTES
        }

        const documentosQueParticipe = datos.idDocumentoNoParticipe
          ? buscarParticipanteHojaRuta.documentosEnLosQueParticipe?.filter(
              (item) => item !== datos.idDocumentoNoParticipe
            )
          : buscarParticipanteHojaRuta.documentosEnLosQueParticipe

        const documentosRevisionActualizado =
          buscarParticipanteHojaRuta.tareasHojaRuta?.documentosEnRevision?.filter(
            (doc) => doc !== datos.idDocumentoTareaCompletado
          )

        return await this.participanteHojaRutaRepositorio.actualizarBandejaParticipante(
          {
            bandeja: datos.bandeja,
            estaConmigo: datos.estaConmigo,
            tareasHojaRuta: {
              pendientes: [
                ...(tareasHojaRuta ? tareasHojaRuta : []),
                ...(datos.tareasHR?.pendientes
                  ? datos.tareasHR.pendientes
                  : []),
              ],
              documentosEnRevision: Array.from(
                new Set([
                  ...(documentosRevisionActualizado || []),
                  ...(datos.tareasHR?.documentosEnRevision || []),
                ])
              ),
              ultimaTareaCompletada:
                datos.tareasHR?.ultimaTareaCompletada ||
                buscarParticipanteHojaRuta.tareasHojaRuta
                  ?.ultimaTareaCompletada ||
                null,
            },
            estado: datos.estadoParticipanteHR,
            participeEnHojaRuta: datos.participeEnHR,
            documentosEnLosQueParticipe: Array.from(
              new Set([
                ...(documentosQueParticipe || []),
                ...(datos.documentosEnLosQueParticipe
                  ? datos.documentosEnLosQueParticipe
                  : []),
              ])
            ),
            derivacionAutomaticaConfigurada:
              datos.derivacionAutomaticaConfigurada,
          },
          buscarParticipanteHojaRuta.id,
          usuarioAuditoria,
          transaction
        )
      }
    }
    return transaction
      ? await op(transaction)
      : await this.participanteHojaRutaRepositorio.runTransaction(op)
  }

  async actualizarParticipanteDocumentoObservado(
    idDocumento: string,
    idHojaRuta: string,
    participante: {
      tipo: ParamTipoParticipanteHR
      idTipo: string
      idUsuario: string | null
    },
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    const participanteHojaRuta = await this.buscarParticipanteHojaRuta(
      idHojaRuta,
      participante,
      transaction
    )

    if (!participanteHojaRuta) {
      throw new NotFoundException(Messages.PARTICIPANTE_HOJA_RUTA_NOT_FOUND)
    }

    // ELIMINAMOS LA TAREA COMPLETADA DEL DOCUMENTO OBSERVADO
    const tareasActuales =
      participanteHojaRuta.tareasHojaRuta?.pendientes.filter(
        (item) => item.idDocumento !== idDocumento
      )

    const documentosEnRevision =
      participanteHojaRuta.tareasHojaRuta?.documentosEnRevision?.filter(
        (doc) => doc !== idDocumento
      )

    const actualizarBandeja =
      !participanteHojaRuta.estaConmigo && tareasActuales?.length === 0

    const documentosActuales =
      participanteHojaRuta.documentosEnLosQueParticipe?.filter(
        (doc) => doc !== idDocumento
      )

    const { inactivarParticipante, participeEnHR } =
      this.verificarSiParticipeEnHojaDeRuta(
        documentosActuales || [],
        participanteHojaRuta
      )

    const datosActualizar = {
      bandeja: participanteHojaRuta.estaConmigo
        ? ParamBandeja.HOJAS_RUTA_PENDIENTES
        : actualizarBandeja
          ? ParamBandeja.HOJAS_RUTA_ATENDIDAS
          : ParamBandeja.HOJAS_RUTA_PENDIENTES,
      tareasHojaRuta: {
        pendientes: tareasActuales || [],
        ultimaTareaCompletada: TareasCompletadasEnum.DOCUMENTO_OBSERVADO,
        documentosEnRevision: documentosEnRevision || [],
      },
      documentosEnLosQueParticipe: documentosActuales,
      participeEnHojaRuta: participeEnHR,
      estado: !inactivarParticipante
        ? EstadoParticipanteHojaRuta.ACTIVO
        : EstadoParticipanteHojaRuta.INACTIVO,
    }

    return await this.participanteHojaRutaRepositorio.actualizarParticipante(
      participanteHojaRuta.id,
      datosActualizar,
      usuarioAuditoria,
      transaction
    )
  }

  async actualizarParticipanteHojaRuta(
    id: string,
    datos: Partial<ParticipanteHojaRuta>,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    return await this.participanteHojaRutaRepositorio.actualizarParticipante(
      id,
      datos,
      usuarioAuditoria,
      transaction
    )
  }

  async actualizarTareasParticipanteHRDocumento(
    datos: {
      tareasHR?: TareasHojaRutaType
      idDocumentoTareaCompletado?: string
      participeEnHojaRuta?: boolean
    },
    filtroActualizarBandeja: FiltroActualizarBandejaHrDto,
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    const buscarParticipanteHojaRuta =
      await this.participanteHojaRutaRepositorio.buscarParticipantePorHojaRuta(
        filtroActualizarBandeja.idHojaRuta,
        {
          tipo: filtroActualizarBandeja.tipoParticipante,
          ids: [filtroActualizarBandeja.idTipoParticipante],
          idUsuario: filtroActualizarBandeja.idUsuario,
        },
        transaction
      )

    if (!buscarParticipanteHojaRuta) {
      return false
    }
    const tareasActuales = buscarParticipanteHojaRuta.tareasHojaRuta
    // eliminamos el documento de la lista de tareas pendientes
    const tareasHojaRuta = tareasActuales?.pendientes.filter(
      (item) => item.idDocumento !== datos.idDocumentoTareaCompletado
    )

    const documentosEnRevision = tareasActuales?.documentosEnRevision.filter(
      (doc) => doc !== datos.idDocumentoTareaCompletado
    )

    return await this.participanteHojaRutaRepositorio.actualizarBandejaParticipante(
      {
        bandeja: buscarParticipanteHojaRuta.bandeja,
        estaConmigo: buscarParticipanteHojaRuta.estaConmigo,
        participeEnHojaRuta: datos.participeEnHojaRuta,
        tareasHojaRuta: {
          pendientes: [
            ...(tareasHojaRuta ? tareasHojaRuta : []),
            ...(datos.tareasHR ? datos.tareasHR.pendientes : []),
          ],
          documentosEnRevision: Array.from(
            new Set([
              ...(documentosEnRevision || []),
              ...(datos.tareasHR?.documentosEnRevision || []),
            ])
          ),
          ultimaTareaCompletada:
            buscarParticipanteHojaRuta.tareasHojaRuta?.ultimaTareaCompletada ||
            null,
        },
        derivacionAutomaticaConfigurada: false,
      },
      buscarParticipanteHojaRuta.id,
      usuarioAuditoria,
      transaction
    )
  }

  /**
   * Actualizamos la bandeja de un participante cuando un documento haya sido eliminado
   * y el participante haya formado parte de la hoja de ruta del documento
   * @param idHojaRuta idHojaRuta del documento
   * @param idDocumento idDocumento eliminado
   * @param participante datos del participante a actualizar
   * @param usuarioAuditoria usuario auditoria del sistema
   * @param transaction
   */
  async actualizarParticipanteHojaRutaDocumentoEliminado(
    idHojaRuta: string,
    idDocumento: string,
    participante: {
      idUsuario: string
      idCargo: string
    },
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    const participanteHojaRuta = await this.buscarParticipanteHojaRuta(
      idHojaRuta,
      {
        idUsuario: participante.idUsuario,
        tipo: ParamTipoParticipanteHR.CARGO,
        idTipo: participante.idCargo,
      },
      transaction
    )

    if (!participanteHojaRuta) {
      throw new PreconditionFailedException(Messages.HOJA_RUTA_NOT_BANDEJA)
    }

    const documentosQueParticipe =
      participanteHojaRuta.documentosEnLosQueParticipe?.filter(
        (item) => item !== idDocumento
      )

    const { inactivarParticipante, participeEnHR } =
      this.verificarSiParticipeEnHojaDeRuta(
        documentosQueParticipe || [],
        participanteHojaRuta
      )

    const modificarEstadoParticipante =
      !participanteHojaRuta.estaConmigo && inactivarParticipante

    const tareasActuales = participanteHojaRuta.tareasHojaRuta?.pendientes
    // eliminamos el documento de la lista de tareas pendientes
    const tareasHojaRuta = tareasActuales?.filter(
      (item) => item.idDocumento !== idDocumento
    )

    const documentosEnRevision =
      participanteHojaRuta.tareasHojaRuta?.documentosEnRevision?.filter(
        (doc) => doc !== idDocumento
      )

    // SI TODAVÍA TIENE TAREAS PENDIENTES, NO SE CAMBIA LA BANDEJA
    const moverBandejaAtendidos: boolean =
      !participanteHojaRuta.estaConmigo &&
      (!tareasHojaRuta || tareasHojaRuta?.length === 0)

    return await this.participanteHojaRutaRepositorio.actualizarBandejaParticipante(
      {
        bandeja: moverBandejaAtendidos
          ? ParamBandeja.HOJAS_RUTA_ATENDIDAS
          : participanteHojaRuta.bandeja,
        estaConmigo: participanteHojaRuta.estaConmigo,
        tareasHojaRuta: {
          pendientes: tareasHojaRuta || [],
          documentosEnRevision: documentosEnRevision || [],
          ultimaTareaCompletada:
            participanteHojaRuta.tareasHojaRuta?.ultimaTareaCompletada || null,
        },
        estado: modificarEstadoParticipante
          ? EstadoParticipanteHojaRuta.INACTIVO
          : EstadoParticipanteHojaRuta.ACTIVO,
        participeEnHojaRuta: participeEnHR,
        documentosEnLosQueParticipe: documentosQueParticipe,
        derivacionAutomaticaConfigurada:
          participanteHojaRuta.derivacionAutomaticaConfigurada,
      },
      participanteHojaRuta.id,
      usuarioAuditoria,
      transaction
    )
  }

  async buscarParticipanteHojaRutaSimple(
    idHojaRuta: string,
    participante: {
      tipo: ParamTipoParticipanteHR
      idTipo: string
      idUsuario: string | null
    },
    transaction?: EntityManager
  ) {
    return await this.participanteHojaRutaRepositorio.buscarParticipantePorHojaRutaSimple(
      idHojaRuta,
      {
        tipo: participante.tipo,
        ids: [participante.idTipo],
        idUsuario: participante.idUsuario,
      },
      transaction
    )
  }

  async buscarParticipanteHojaRuta(
    idHojaRuta: string,
    participante: {
      tipo: ParamTipoParticipanteHR
      idTipo: string
      idUsuario: string | null
    },
    transaction?: EntityManager
  ) {
    return await this.participanteHojaRutaRepositorio.buscarParticipantePorHojaRuta(
      idHojaRuta,
      {
        tipo: participante.tipo,
        ids: [participante.idTipo],
        idUsuario: participante.idUsuario,
      },
      transaction
    )
  }

  private async obtenerNombreParticipanteHojaRuta(
    tipoParticipante: ParamTipoParticipanteHR,
    participante: ParticipanteHojaRuta,
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    let valorNombreParticipante: string
    let valorGeneroParticipante: string | undefined | null
    let valorFotoPerfilParticipante: string | undefined | null
    let nombreUsuarioAtencion: string

    switch (tipoParticipante) {
      case ParamTipoParticipanteHR.CARGO:
        valorNombreParticipante =
          participante.participanteTipoCargo?.nombre || ''
        nombreUsuarioAtencion = UtilService.armarNombreCompleto(
          participante.usuario.persona
        )
        valorGeneroParticipante = participante.usuario.persona.genero
        valorFotoPerfilParticipante = participante.usuario.persona.fotoPerfil
        break
      case ParamTipoParticipanteHR.VENTANILLA: {
        const usuarioAtencion =
          await this.usuarioConsultaServicio.buscarUsuarioInternoPorId(
            usuarioAuditoria,
            transaction
          )

        valorNombreParticipante =
          participante.participanteTipoVentanilla?.nombre || ''
        nombreUsuarioAtencion = usuarioAtencion
          ? UtilService.armarNombreCompleto(usuarioAtencion.datosPersonales)
          : ParamTipoParticipanteHR.VENTANILLA
        valorGeneroParticipante = usuarioAtencion.datosPersonales.genero
        valorFotoPerfilParticipante = usuarioAtencion.datosPersonales.fotoPerfil
        break
      }
      case ParamTipoParticipanteHR.USUARIO:
        valorNombreParticipante = ParamTipoParticipanteHR.USUARIO
        nombreUsuarioAtencion = UtilService.armarNombreCompleto(
          participante.usuario.persona
        )
        valorGeneroParticipante = participante.usuario.persona.genero
        valorFotoPerfilParticipante = participante.usuario.persona.fotoPerfil
        break
      case ParamTipoParticipanteHR.ENTIDAD: {
        const usuarioAtencion =
          await this.usuarioExtendidoServicio.obtenerInfoPersona(
            usuarioAuditoria,
            transaction
          )

        valorNombreParticipante =
          participante.participanteTipoEntidad?.nombre || ''
        nombreUsuarioAtencion = usuarioAtencion?.persona
          ? UtilService.armarNombreCompleto(usuarioAtencion.persona)
          : ''
        valorGeneroParticipante = usuarioAtencion?.persona.genero
        valorFotoPerfilParticipante = usuarioAtencion?.persona.fotoPerfil
        break
      }
      case ParamTipoParticipanteHR.GESTOR_CORRESPONDENCIA: {
        const usuarioAtencion =
          await this.usuarioConsultaServicio.buscarUsuarioInternoPorId(
            usuarioAuditoria,
            transaction
          )
        valorNombreParticipante =
          participante.participanteTipoGestorCorrespondencia?.nombre || ''
        nombreUsuarioAtencion = usuarioAtencion
          ? UtilService.armarNombreCompleto(usuarioAtencion.datosPersonales)
          : 'Gestor correspondencia'
        valorGeneroParticipante = usuarioAtencion.datosPersonales.genero
        valorFotoPerfilParticipante = usuarioAtencion.datosPersonales.fotoPerfil
        break
      }
      default:
        valorNombreParticipante = ''
        nombreUsuarioAtencion = ''
        valorGeneroParticipante = ''
        valorFotoPerfilParticipante = ''
        break
    }

    return {
      valorNombreParticipante,
      nombreUsuarioAtencion: nombreUsuarioAtencion,
      valorGeneroParticipante,
      valorFotoPerfilParticipante,
    }
  }

  async obtenerHojaRutaPorParticipante(
    idHojaRuta: string,
    participante: {
      tipo: ParamTipoParticipanteHR
      ids: string[]
      idUsuario: string | null
    },
    transaction?: EntityManager
  ) {
    return await this.participanteHojaRutaRepositorio.buscarParticipantePorHojaRuta(
      idHojaRuta,
      participante,
      transaction
    )
  }

  verificarSiParticipeEnHojaDeRuta(
    documentosActuales: string[],
    participanteHojaRuta: {
      derivadoA: ParticipanteDerivacionJSON
      derivadoPor: ParticipanteDerivacionJSON
      participeEnHojaRuta: boolean
      hojaRuta: {
        cite: {
          cite: string
        }
      }
    }
  ) {
    const participeEnMasDeUnDocumento =
      Array.isArray(documentosActuales) && documentosActuales.length >= 1

    const deriveLaHojaDeRuta = !!participanteHojaRuta.derivadoA
    const meDerivaronLaHojaDeRuta = !!participanteHojaRuta.derivadoPor

    const participeEnHR = participanteHojaRuta.participeEnHojaRuta
      ? deriveLaHojaDeRuta ||
        meDerivaronLaHojaDeRuta ||
        participeEnMasDeUnDocumento
      : participanteHojaRuta.participeEnHojaRuta

    const inactivarParticipante = !participeEnHR && !participeEnMasDeUnDocumento

    return {
      participeEnHR,
      inactivarParticipante,
    }
  }
}
