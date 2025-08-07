import { Inject, Injectable, PreconditionFailedException } from '@nestjs/common'
import { BaseService } from '../../../common/base'
import {
  FiltroDestinatarioDto,
  ParticipanteInfoDto,
} from '../flujo-aprobacion/dto'
import { ParticipanteAuditoria } from '../../../common/dto/abstract-controller.dto'
import { UtilService } from '../../../common/lib/util.service'
import { ListaPermisosDerivacionDto } from '../../admin/permisos-derivacion/dto'
import { TipoPermisosDerivacionEnum } from '../../admin/permisos-derivacion/constant'
import {
  ParamTipoAsignacionCargo,
  ParamTipoParticipanteHR,
} from '../../../common/constants/parametro.enum'
import { PermisoDerivacionRepository } from '../../admin/permisos-derivacion/repository'
import {
  ConfigDerivacionAutomaticaType,
  ValorDerivacionAutomatica,
} from './types'
import { TipoCreacionDocumento } from '../../correspondencia/documentos/constant'
import { EntityManager } from 'typeorm'
import { PermisosConfiguracionesService } from '../../admin/permisos-derivacion/service'
import { Messages } from '../../../common/constants/response-messages'
import {
  DerivacionesHojaRutaDto,
  TipoDerivacion,
} from '../../correspondencia/derivaciones/dto/derivar-hoja-ruta.dto'
import { VerificarUsuarioCargoService } from '../flujo-aprobacion'
import { ComisionUsuarioService } from '../../admin/organismos/service'
import { ParticipanteHojaRutaRepository } from '../../correspondencia/hojas-ruta/repository'
import { EstadoHojaRuta } from '../../correspondencia/hojas-ruta/constant'
import { VentanillaEstado } from '../../admin/ventanillas/constant'
import { GestorCorrespondenciaEstado } from '../../admin/gestores-correspondencia/constant'
import dayjs from 'dayjs'
import { VENTANILLA_DIGITAL } from '../../../common/constants'
import { GestorCorrespondenciaRepository } from '../../admin/gestores-correspondencia/repository'
import { VentanillaRepository } from '../../admin/ventanillas/repository'

@Injectable()
export class DerivacionAutomaticaService extends BaseService {
  constructor(
    private permisoDerivacionRepositorio: PermisoDerivacionRepository,
    private permisosConfiguracionesServicio: PermisosConfiguracionesService,
    private verificarUsuarioCargoServicio: VerificarUsuarioCargoService,
    private comisionUsuarioServicio: ComisionUsuarioService,
    @Inject(ParticipanteHojaRutaRepository)
    private participanteHojaRutaRepositorio: ParticipanteHojaRutaRepository,
    @Inject(GestorCorrespondenciaRepository)
    private gestorCorrespondenciaRepositorio: GestorCorrespondenciaRepository,
    @Inject(VentanillaRepository)
    private ventanillaRepositorio: VentanillaRepository
  ) {
    super()
  }

  async obtenerValorComponente(
    valorDerivacionAutomatica: ValorDerivacionAutomatica,
    idDocumento: string | null,
    hojaRuta: {
      estado: EstadoHojaRuta
      idHojaRuta: string | null
    },
    configDerivacionAutomatica: ConfigDerivacionAutomaticaType,
    participantePropietarioDoc: {
      idTipo: string
      tipo: ParamTipoParticipanteHR
      idUsuario: string
    },
    compRestrictivos: boolean,
    origenCreacionDocumento: TipoCreacionDocumento,
    transaction: EntityManager
  ) {
    if (
      (!valorDerivacionAutomatica ||
        valorDerivacionAutomatica.derivarA?.length === 0) &&
      origenCreacionDocumento === TipoCreacionDocumento.CREAR &&
      compRestrictivos &&
      configDerivacionAutomatica.requerido
    ) {
      throw new PreconditionFailedException(
        'La derivación automática es requerida.'
      )
    }

    // VERIFICAR SI LA HOJA DE RUTA ESTA CON EL PARTICIPANTE
    if (
      (valorDerivacionAutomatica?.derivacionAutomatica ||
        (valorDerivacionAutomatica?.derivarA &&
          valorDerivacionAutomatica?.derivarA?.length > 0)) &&
      hojaRuta.idHojaRuta &&
      compRestrictivos
    ) {
      const participanteHojaRuta =
        await this.participanteHojaRutaRepositorio.buscarParticipantePorHojaRuta(
          hojaRuta.idHojaRuta,
          {
            ids: [participantePropietarioDoc.idTipo],
            tipo: participantePropietarioDoc.tipo,
            idUsuario: participantePropietarioDoc.idUsuario,
          },
          transaction
        )

      const mensajeBase =
        'No se puede agregar el componente "derivación automática"'

      if (!participanteHojaRuta || !participanteHojaRuta.estaConmigo) {
        throw new PreconditionFailedException(
          `${mensajeBase} debido a que la hoja de ruta no se encuentra en su bandeja.`
        )
      }

      if (
        participanteHojaRuta.tareasHojaRuta &&
        participanteHojaRuta.tareasHojaRuta?.pendientes?.filter(
          (doc) => doc.idDocumento !== idDocumento
        )?.length > 0
      ) {
        throw new PreconditionFailedException(
          `${mensajeBase} debido a que la hoja de ruta tiene tareas pendientes.`
        )
      }

      const documentosEnRevision =
        participanteHojaRuta.tareasHojaRuta?.documentosEnRevision?.filter(
          (item) => item !== idDocumento
        )

      if (documentosEnRevision && documentosEnRevision?.length > 0) {
        throw new PreconditionFailedException(
          `${mensajeBase} debido a que la hoja de ruta tiene documentos que requieren su atención.`
        )
      }
    }

    return await this.armarValorDerivacionAutomatica(
      valorDerivacionAutomatica,
      hojaRuta,
      configDerivacionAutomatica,
      idDocumento,
      {
        idTipoPermisoDerivacion: participantePropietarioDoc.idTipo,
        tipoPermisosDerivacion: participantePropietarioDoc.tipo,
        idUsuarioPropietarioDoc: participantePropietarioDoc.idUsuario,
      },
      transaction
    )
  }

  /**
   * Armamos el valor del componente para la derivación automática
   * @param valor {ValorDerivacionAutomatica} Valor de la derivación automática
   * @param hojaRuta { { estado: EstadoHojaRuta } } Estado de la hoja de ruta
   * @param configDerivacionAutomatica {ConfigDerivacionAutomaticaType} Configuración del componente derivación automática
   * @param idDocumento {string | null} Id del documento
   * @param opcionesDerivacion {object} Opciones de derivación
   * @param transaction
   * */
  async armarValorDerivacionAutomatica(
    valor: ValorDerivacionAutomatica,
    hojaRuta: {
      estado: EstadoHojaRuta
    },
    configDerivacionAutomatica: ConfigDerivacionAutomaticaType,
    idDocumento: string | null,
    opcionesDerivacion: {
      idTipoPermisoDerivacion: string
      tipoPermisosDerivacion: ParamTipoParticipanteHR
      idUsuarioPropietarioDoc: string
    },
    transaction: EntityManager
  ) {
    const valorComponente: ValorDerivacionAutomatica = {
      derivarA: [],
      derivacionAutomatica: valor?.derivacionAutomatica || false,
    }

    if (
      (!valor && !configDerivacionAutomatica.requerido) ||
      (!valor?.derivacionAutomatica && !configDerivacionAutomatica.requerido)
    ) {
      return valorComponente
    }

    if (
      valor?.derivacionAutomatica &&
      (!valor?.derivarA || valor?.derivarA.length === 0)
    ) {
      throw new PreconditionFailedException(
        'Debes seleccionar al menos un destinatario para el componente de derivación automática.'
      )
    }

    if (valor.derivarA) {
      const { derivacionesVerificadas } = await this.verificarDerivacion(
        valor.derivarA,
        { estado: hojaRuta.estado },
        opcionesDerivacion.idUsuarioPropietarioDoc,
        {
          idTipo: opcionesDerivacion.idTipoPermisoDerivacion,
          tipo: opcionesDerivacion.tipoPermisosDerivacion,
        },
        opcionesDerivacion.idUsuarioPropietarioDoc,
        transaction
      )

      for (const derivacion of derivacionesVerificadas) {
        valorComponente.derivarA?.push({
          destinatario: derivacion.destinatario,
          idDocumentoPrincipal: idDocumento || '',
          proveido: derivacion.proveido || '-',
          plazoAtencion: derivacion.plazoAtencion,
          tipoDerivacion: derivacion.tipoDerivacion,
          idUsuarioAtencion: derivacion.idUsuarioAtencion || null,
          prioridad: derivacion.prioridad,
        })
      }
    }

    return valorComponente
  }

  async obtenerListaDestinatarios(
    datos: FiltroDestinatarioDto,
    usuarioAuditoria: string,
    participante: ParticipanteAuditoria
  ) {
    const { idTipoParticipante, idOrganismo } =
      this.obtenerParticipanteAuditoria(
        'para obtener los permisos de derivación automática',
        participante,
        datos.realizarAccionComo
      )

    const tipoParticipante = UtilService.obtenerTipoParticipante(
      participante.tipo
    )

    return await this.armarPermisosDerivacion(
      {
        idTipo: idTipoParticipante,
        tipoPermisoDerivacion: tipoParticipante,
        tipoParticipante: participante.tipo,
        idOrganismo: idOrganismo,
      },
      usuarioAuditoria,
      datos.filtro
    )
  }

  async armarPermisosDerivacion(
    participante: ParticipanteInfoDto,
    usuarioAuditoria: string,
    filtro: string
  ) {
    const { idTipo, tipoPermisoDerivacion } = participante

    const destinosDerivacion: Record<string, ListaPermisosDerivacionDto> = {}
    const cargosDeUnidades =
      await this.permisoDerivacionRepositorio.obtenerPermisosHaciaUnidades(
        [idTipo],
        tipoPermisoDerivacion,
        filtro
      )
    for (const item of cargosDeUnidades) {
      if (item.idUsuario === usuarioAuditoria) continue
      if (item.idCargo && item.idCargo !== idTipo) {
        const nuevoItem: ListaPermisosDerivacionDto = {
          idTipo: item.idCargo,
          tipo: TipoPermisosDerivacionEnum.CARGO,
          nombre: UtilService.armarNombreCompleto({
            nombres: item.nombresPersona,
            primerApellido: item.primerApellidoPersona,
            segundoApellido: item.segundoApellidoPersona,
          }),
          titulo: item.nombreCargo,
          cargoInterino:
            item.tipoAsignacion === ParamTipoAsignacionCargo.INTERINO,
          idUsuario: item.idUsuario,
        }
        const key1 = `${nuevoItem.tipo}_${nuevoItem.idTipo}_${nuevoItem.idUsuario}`
        destinosDerivacion[key1] = nuevoItem
      }
    }
    const cargosDirectos =
      await this.permisoDerivacionRepositorio.obtenerPermisosHaciaCargos(
        [idTipo],
        tipoPermisoDerivacion,
        filtro
      )
    for (const item of cargosDirectos) {
      if (item.idUsuario === usuarioAuditoria) continue
      if (item.idCargo && item.idCargo !== idTipo) {
        const nuevoItem: ListaPermisosDerivacionDto = {
          idTipo: item.idCargo,
          tipo: TipoPermisosDerivacionEnum.CARGO,
          nombre: UtilService.armarNombreCompleto({
            nombres: item.nombresPersona,
            primerApellido: item.primerApellidoPersona,
            segundoApellido: item.segundoApellidoPersona,
          }),
          cargoInterino:
            item.tipoAsignacion === ParamTipoAsignacionCargo.INTERINO,
          titulo: item.nombreCargo,
          idUsuario: item.idUsuario,
        }
        const key1 = `${nuevoItem.tipo}_${nuevoItem.idTipo}_${nuevoItem.idUsuario}`
        destinosDerivacion[key1] = nuevoItem
      }
    }
    const ventanillasFisicas =
      await this.permisoDerivacionRepositorio.obtenerPermisosHaciaVentanillasFisicas(
        [idTipo],
        tipoPermisoDerivacion,
        filtro
      )
    for (const item of ventanillasFisicas) {
      if (
        item.idVentanilla === idTipo &&
        participante.tipoParticipante === ParamTipoParticipanteHR.VENTANILLA
      ) {
        continue
      }
      const nuevoItem: ListaPermisosDerivacionDto = {
        idTipo: item.idVentanilla,
        tipo: TipoPermisosDerivacionEnum.VENTANILLA,
        nombre: item.nombreVentanilla,
        titulo: TipoPermisosDerivacionEnum.VENTANILLA,
        cargoInterino: false,
      }
      const key1 = `${nuevoItem.tipo}_${nuevoItem.idTipo}_${nuevoItem.idUsuario}`

      if (item.idVentanilla) {
        destinosDerivacion[key1] = nuevoItem
      }
    }
    const gestoresCorrespondencia =
      await this.permisoDerivacionRepositorio.obtenerPermisosHaciaGestoresCorrespondencia(
        [idTipo],
        tipoPermisoDerivacion,
        filtro
      )
    for (const item of gestoresCorrespondencia) {
      if (
        item.idGestorCorrespondencia === idTipo &&
        participante.tipoParticipante ===
          ParamTipoParticipanteHR.GESTOR_CORRESPONDENCIA
      ) {
        continue
      }
      const nuevoItem: ListaPermisosDerivacionDto = {
        idTipo: item.idGestorCorrespondencia,
        tipo: TipoPermisosDerivacionEnum.GESTOR_CORRESPONDENCIA,
        nombre: item.nombreGestorCorrespondencia,
        titulo: 'Gestor de correspondencia',
        cargoInterino: false,
      }
      const key1 = `${nuevoItem.tipo}_${nuevoItem.idTipo}_${nuevoItem.idUsuario}`
      if (item.idGestorCorrespondencia) {
        destinosDerivacion[key1] = nuevoItem
      }
    }
    return Object.keys(destinosDerivacion).map((key) => destinosDerivacion[key])
  }

  async verificarDerivacion(
    derivacionesDto: DerivacionesHojaRutaDto[],
    hojaRuta: {
      estado: EstadoHojaRuta
    },
    idUsuarioQueDeriva: string,
    participante: {
      idTipo: string
      tipo: ParamTipoParticipanteHR
    },
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    const derivacionOriginal = derivacionesDto.filter(
      (derivacion) => derivacion.tipoDerivacion === TipoDerivacion.ORIGINAL
    )

    if (derivacionOriginal?.length > 1) {
      throw new PreconditionFailedException(
        Messages.DERIVACION_ORIGINAL_REPEATED
      )
    }

    const derivacionesVerificadas: DerivacionesHojaRutaDto[] = []
    let derivacionOriginalVerificada: DerivacionesHojaRutaDto | undefined =
      undefined

    let esGestorSalida: boolean | undefined = undefined
    for (const derivacion of derivacionesDto) {
      if (
        hojaRuta.estado === EstadoHojaRuta.CERRADO ||
        hojaRuta.estado === EstadoHojaRuta.ANULADO
      ) {
        throw new PreconditionFailedException(
          'La hoja de ruta no se puede derivar debido a que esta se encuentra cerrada.'
        )
      }

      const validarTiempoEstimado = this.verificarTiempoEstimado(derivacion)

      if (!validarTiempoEstimado) {
        throw new PreconditionFailedException(Messages.INVALID_ESTIMATED_TIME)
      }

      /// #region VERIFICAR REPETIDOS DERIVACIÓN
      const buscarRepetido = (derivacionesDto) => {
        return derivacionesDto.find((item, index) => {
          // Validación de destinatarios repetidos por idTipo y tipo
          const destinatarioRepetido =
            !item.destinatario.idUsuario &&
            derivacionesDto.findIndex(
              (item2) =>
                item2.destinatario.idTipo === item.destinatario.idTipo &&
                item2.destinatario.tipo === item.destinatario.tipo
            ) !== index

          // Validación de usuarios repetidos por idUsuario
          const usuarioRepetido =
            item.destinatario.idUsuario &&
            derivacionesDto.findIndex(
              (item2) =>
                item2.destinatario.idUsuario === item.destinatario.idUsuario
            ) !== index

          return destinatarioRepetido || usuarioRepetido
        })
      }
      const repetido = buscarRepetido(derivacionesDto)
      if (repetido) {
        throw new PreconditionFailedException(
          `El participante ${repetido.destinatario.nombre} se encuentra repetido.`
        )
      }
      //////

      if (
        (participante.idTipo === derivacion.destinatario.idTipo &&
          participante.tipo === derivacion.destinatario.tipo) ||
        idUsuarioQueDeriva === derivacion.destinatario.idUsuario
      ) {
        throw new PreconditionFailedException(
          `No puede derivar la hoja de ruta a si mismo`
        )
      }

      let nombreDestinatario: string = ''
      let tituloDestinario: string = ''
      switch (derivacion.destinatario.tipo) {
        case ParamTipoParticipanteHR.CARGO: {
          if (typeof derivacion.destinatario.cargoInterino === 'undefined') {
            throw new PreconditionFailedException(
              'Debe especificar si el cargo destinatario es interino o no'
            )
          }

          if (!derivacion.destinatario.idUsuario)
            throw new PreconditionFailedException(
              'No se puede derivar a un cargo si no se ha especificado el usuario'
            )
          const participanteUsuario =
            await this.verificarUsuarioCargoServicio.verificarUsuarioCargoActivo(
              derivacion.destinatario.idUsuario,
              derivacion.destinatario.idTipo,
              'derivar la hoja de ruta a este usuario',
              transaction
            )

          if (
            derivacion.destinatario.cargoInterino &&
            participanteUsuario.tipoAsignacion !==
              ParamTipoAsignacionCargo.INTERINO
          ) {
            throw new PreconditionFailedException(
              `No se puede derivar la hoja de ruta debido a que el destinatario seleccionado indica ser interino cuando no lo es.`
            )
          }

          if (
            participanteUsuario.tipoAsignacion ===
              ParamTipoAsignacionCargo.INTERINO &&
            !derivacion.destinatario.cargoInterino
          ) {
            throw new PreconditionFailedException(
              `No se puede derivar la hoja de ruta debido a que el destinatario seleccionado es interino y no ha sido marcado como interino.`
            )
          }

          nombreDestinatario = UtilService.armarNombreCompleto(
            participanteUsuario.usuario.persona
          )
          tituloDestinario = UtilService.armarNombreCargoAsignado({
            tituloCargo: participanteUsuario.cargo.nombre,
            esInterino:
              participanteUsuario.tipoAsignacion ===
              ParamTipoAsignacionCargo.INTERINO,
          })
          break
        }
        case ParamTipoParticipanteHR.VENTANILLA: {
          const ventanilla = await this.ventanillaRepositorio.buscarPorId(
            derivacion.destinatario.idTipo
          )
          if (!ventanilla || ventanilla.estado !== VentanillaEstado.ACTIVO) {
            throw new PreconditionFailedException(
              `No se puede derivar la hoja de ruta debido a que la ventanilla "${derivacion.destinatario.nombre}" no existe o no contiene un estado valido.`
            )
          }
          nombreDestinatario = ventanilla.nombre
          tituloDestinario = 'Ventanilla'
          break
        }
        case ParamTipoParticipanteHR.GESTOR_CORRESPONDENCIA: {
          const gestorCorrespondencia =
            await this.gestorCorrespondenciaRepositorio.buscarPorId(
              derivacion.destinatario.idTipo
            )
          if (
            !gestorCorrespondencia ||
            gestorCorrespondencia.estado !== GestorCorrespondenciaEstado.ACTIVO
          ) {
            throw new PreconditionFailedException(
              `No se puede derivar la hoja de ruta debido a que el gestor de correspondencia "${derivacion.destinatario.nombre}" no existe o no contiene un estado valido.`
            )
          }
          nombreDestinatario = gestorCorrespondencia.nombre
          tituloDestinario = 'Gestor de correspondencia'
          esGestorSalida = gestorCorrespondencia.gestorSalida
          break
        }
        default:
          throw new PreconditionFailedException(
            'No se puede derivar la hoja de ruta debido a que no se pudo identificar el tipo de participante.'
          )
      }

      await this.verificarPermisoDerivacion(
        derivacion,
        {
          idTipo: participante.idTipo,
          tipo: participante.tipo,
        },
        usuarioAuditoria
      )

      const derivacionVerificada: DerivacionesHojaRutaDto = {
        destinatario: {
          titulo: tituloDestinario,
          tipo: derivacion.destinatario.tipo,
          idTipo: derivacion.destinatario.idTipo,
          idUsuario:
            derivacion.destinatario.tipo === ParamTipoParticipanteHR.CARGO
              ? derivacion.destinatario.idUsuario
              : null,
          cargoInterino: derivacion.destinatario.cargoInterino,
          nombre: nombreDestinatario,
          fotoPerfil: derivacion.destinatario.fotoPerfil,
          genero: derivacion.destinatario.genero,
        },
        proveido: derivacion.proveido,
        otroProveido: derivacion.otroProveido,
        plazoAtencion: derivacion.plazoAtencion
          ? dayjs(derivacion.plazoAtencion).endOf('day').toDate()
          : null,
        prioridad: derivacion.prioridad,
        idDocumentoPrincipal: derivacion.idDocumentoPrincipal,
        idUsuarioAtencion:
          derivacion.destinatario.tipo === ParamTipoParticipanteHR.CARGO
            ? derivacion.destinatario.idUsuario
            : null,
        tipoDerivacion: derivacion.tipoDerivacion,
      }

      if (derivacion.tipoDerivacion === TipoDerivacion.ORIGINAL) {
        derivacionOriginalVerificada = derivacionVerificada
      }
      derivacionesVerificadas.push(derivacionVerificada)
    }

    return {
      derivacionOriginal: derivacionOriginalVerificada,
      derivacionesVerificadas,
      esGestorSalida,
    }
  }

  private async verificarPermisoDerivacion(
    derivacion: DerivacionesHojaRutaDto,
    participante: {
      idTipo: string
      tipo: ParamTipoParticipanteHR
    },
    usuarioAuditoria: string
  ) {
    const tipoParticipante = UtilService.obtenerTipoParticipante(
      participante.tipo
    )

    const idParticipante =
      participante.tipo === ParamTipoParticipanteHR.USUARIO ||
      participante.tipo === ParamTipoParticipanteHR.ENTIDAD
        ? VENTANILLA_DIGITAL
        : participante.idTipo

    const comision =
      participante.tipo === ParamTipoParticipanteHR.CARGO
        ? await this.comisionUsuarioServicio.obtenerComisionActiva(
            usuarioAuditoria
          )
        : null

    const idOrganismoComision = comision?.idOrganismo
    const derivacionesPermitidas =
      await this.permisosConfiguracionesServicio.opcionesDerivacionPorTipo(
        [idParticipante],
        tipoParticipante as TipoPermisosDerivacionEnum,
        usuarioAuditoria,
        idOrganismoComision
      )

    if (derivacionesPermitidas.length === 0) {
      throw new PreconditionFailedException(Messages.PERMISOS_NOT_FOUND)
    }

    const tipoParticipanteDerivacion = UtilService.obtenerTipoParticipante(
      derivacion.destinatario.tipo
    )

    const derivacionVerificada = derivacionesPermitidas.find(
      (item) =>
        item.tipo === tipoParticipanteDerivacion &&
        item.idTipo === derivacion.destinatario.idTipo
    )

    if (!derivacionVerificada) {
      throw new PreconditionFailedException(
        `No tiene los permisos suficientes para derivar a ${derivacion.destinatario.nombre}.`
      )
    }
  }

  private verificarTiempoEstimado(derivacion: DerivacionesHojaRutaDto) {
    if (derivacion.plazoAtencion) {
      const tiempoEstimado = dayjs(derivacion.plazoAtencion).startOf('day')
      const tiempoActual = dayjs().startOf('day')
      if (tiempoEstimado.isBefore(tiempoActual)) {
        return false
      }
    }
    return true
  }
}
