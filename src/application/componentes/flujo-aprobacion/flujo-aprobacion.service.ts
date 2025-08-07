import { Inject, Injectable, PreconditionFailedException } from '@nestjs/common'
import { BaseService } from '../../../common/base'
import { ParticipanteAuditoria } from '../../../common/dto/abstract-controller.dto'
import { ListaPermisosDerivacionDto } from '../../admin/permisos-derivacion/dto'
import {
  ParamTipoAsignacionCargo,
  ParamTipoParticipanteHR,
} from '../../../common/constants/parametro.enum'
import { UsuarioCargoEstado } from '../../admin/cargos/constant'
import dayjs from 'dayjs'
import { UtilService } from '../../../common/lib/util.service'
import { UsuarioExtendidoService } from '../../../core/usuario/service/usuarioExtendido.service'
import { TipoPermisosDerivacionEnum } from '../../admin/permisos-derivacion/constant'
import { PermisoDerivacionRepository } from '../../admin/permisos-derivacion/repository'
import { FiltroDestinatarioDto, ParticipanteInfoDto } from './dto'
import { DestinatarioDerivacionDto } from '../../correspondencia/solicitudes-ventanilla/dto/derivar-hoja-ruta.dto'
import { CargoService } from '../../admin/cargos/service'
import { ConfigFlujoAprobacionType, ValorFlujoAprobacion } from './types'
import { EntityManager } from 'typeorm'
import { VerificarUsuarioCargoService } from './verificar-usuario-cargo.service'
import { ComisionUsuarioService } from '../../admin/organismos/service'

@Injectable()
export class FlujoAprobacionService extends BaseService {
  constructor(
    @Inject(PermisoDerivacionRepository)
    private permisoDerivacionRepositorio: PermisoDerivacionRepository,
    private usuarioExtendidoServicio: UsuarioExtendidoService,
    private cargoServicio: CargoService,
    private verificarUsuarioCargoServicio: VerificarUsuarioCargoService,
    private comisionUsuarioServicio: ComisionUsuarioService
  ) {
    super()
  }

  /**
   * Obtenemos el valor del flujo de aprobación para los componentes de flujo de aprobación
   * @param valorFlujoAprobacion {DestinatarioDerivacionDto[]} Valores del flujo de aprobación
   * @param config {ConfigFlujoAprobacionType} Configuración del flujo de aprobación
   * @param compRestrictivos {boolean} Componentes restrictivos
   * @param multiplesPara {boolean} Indica si se permiten multiples destinatarios (PARA)
   * @param participante Participante ParticipanteInfoDto
   * @param componente {'invisible' | 'visible'} Indica cuál componente de aprobación es
   * @param transaction {EntityManager} Transacción
   */
  async armarValorComponenteFlujoAprobacion(
    valorFlujoAprobacion: ValorFlujoAprobacion,
    config: ConfigFlujoAprobacionType,
    compRestrictivos: boolean,
    multiplesPara: boolean,
    participante: {
      idTipo: string
      tipo: ParamTipoParticipanteHR
      nombreTipo: string
      idUsuario: string
    },
    componente: 'invisible' | 'visible',
    transaction: EntityManager
  ) {
    const valorFlujoAprobacionGuardar: ValorFlujoAprobacion = {
      de: [],
      via: [],
      para: [],
    }

    const nombreComponente =
      componente === 'invisible'
        ? 'flujo de aprobación invisible'
        : 'flujo de aprobación'

    if (
      compRestrictivos &&
      !valorFlujoAprobacion &&
      !valorFlujoAprobacion['de'] &&
      config.requerido?.de
    ) {
      throw new PreconditionFailedException(
        `El campo DE en el componente ${nombreComponente} es requerido.`
      )
    }
    const participantesDe = valorFlujoAprobacion['de']

    if (
      (!participantesDe || participantesDe?.length === 0) &&
      config.de &&
      config.requerido?.de &&
      compRestrictivos
    ) {
      throw new PreconditionFailedException(
        `El campo DE en el ${nombreComponente} es requerido.`
      )
    }

    const participantesVia = valorFlujoAprobacion['via']
    if (
      (!participantesVia || participantesVia?.length === 0) &&
      config.via &&
      config.requerido?.via &&
      compRestrictivos
    ) {
      throw new PreconditionFailedException(
        `El campo VIA en el ${nombreComponente} es requerido.`
      )
    }

    const participantesPara = valorFlujoAprobacion['para']
    if (
      (!participantesPara || participantesPara?.length === 0) &&
      config.para &&
      config.requerido?.para &&
      compRestrictivos
    ) {
      throw new PreconditionFailedException(
        `El campo PARA en el ${nombreComponente} es requerido.`
      )
    }

    if (
      participantesPara &&
      participantesPara?.length > 1 &&
      config.para &&
      !multiplesPara &&
      compRestrictivos
    ) {
      throw new PreconditionFailedException(
        `El campo PARA en el ${nombreComponente} solo acepta un destinatario.`
      )
    }

    if (valorFlujoAprobacion.de && valorFlujoAprobacion.de?.length > 0) {
      valorFlujoAprobacionGuardar.de =
        await this.verificarUsuarioCargoServicio.verificarParticipantesDocumentoUsuariosCargo(
          valorFlujoAprobacion.de.map((item) => ({
            idTipo: item.idTipo,
            tipo: item.tipo,
            titulo: item.titulo || '',
            idUsuario: item.idUsuario,
            nombre: item.nombre,
          })),
          transaction
        )
    }

    if (valorFlujoAprobacion.via && valorFlujoAprobacion.via.length > 0) {
      valorFlujoAprobacionGuardar.via =
        await this.verificarUsuarioCargoServicio.verificarParticipantesDocumentoUsuariosCargo(
          valorFlujoAprobacion.via.map((item) => ({
            idTipo: item.idTipo,
            tipo: item.tipo,
            titulo: item.titulo || '',
            idUsuario: item.idUsuario,
            nombre: item.nombre,
          })),
          transaction
        )
      await this.verificarUsuarioCargoServicio.verificarPermisosFlujoAprobacionDocumento(
        participante,
        valorFlujoAprobacionGuardar.via
      )
    }

    if (valorFlujoAprobacion.para && valorFlujoAprobacion.para.length > 0) {
      valorFlujoAprobacionGuardar.para =
        await this.verificarUsuarioCargoServicio.verificarParticipantesDocumentoUsuariosCargo(
          valorFlujoAprobacion.para.map((item) => ({
            idTipo: item.idTipo,
            tipo: item.tipo,
            titulo: item.titulo || '',
            idUsuario: item.idUsuario,
            nombre: item.nombre,
          })),
          transaction
        )
      await this.verificarUsuarioCargoServicio.verificarPermisosFlujoAprobacionDocumento(
        participante,
        valorFlujoAprobacionGuardar.para
      )
    }

    return valorFlujoAprobacionGuardar
  }

  async obtenerListaDestinatarios(
    datos: FiltroDestinatarioDto,
    participante: ParticipanteAuditoria,
    usuarioAuditoria: string
  ) {
    const { idTipoParticipante, idOrganismo } =
      this.obtenerParticipanteAuditoria(
        'para obtener los permisos de derivación',
        participante,
        datos.realizarAccionComo
      )

    const tipoParticipante = UtilService.obtenerTipoParticipante(
      participante.tipo
    )

    const comision =
      participante.tipo === ParamTipoParticipanteHR.CARGO
        ? await this.comisionUsuarioServicio.obtenerComisionActiva(
            usuarioAuditoria
          )
        : null

    return await this.armarPermisosFlujoAprobacion(
      {
        idTipo: idTipoParticipante,
        tipoPermisoDerivacion: tipoParticipante,
        tipoParticipante: participante.tipo,
        idOrganismo: idOrganismo,
        idOrganismoComision: comision?.idOrganismo,
      },
      usuarioAuditoria,
      datos.filtro,
      idOrganismo,
      comision?.idOrganismo
    )
  }

  async obtenerDestinatariosFlujoAprobacionDE(
    participante: ParticipanteAuditoria,
    query: FiltroDestinatarioDto,
    usuarioAuditoria: string
  ) {
    const { idTipoParticipante, idRegional } =
      this.obtenerParticipanteAuditoria(
        'para obtener los permisos de derivación',
        participante,
        query.realizarAccionComo
      )

    if (!idRegional) {
      throw new PreconditionFailedException(
        'No se encontró la regional del participante. No se puede obtener los permisos de derivación.'
      )
    }

    const valorInicialDe = await this.armarValorInicialDe(
      participante,
      idTipoParticipante,
      usuarioAuditoria
    )
    return await this.armarPermisosDerivacionDe(
      idRegional,
      valorInicialDe,
      query.filtro,
      usuarioAuditoria
    )
  }

  /**
   * Obtenemos los participantes que pueden formar parte del flujo de aprobación de un documento
   * @param participante del que se obtienen los permisos
   * @param usuarioAuditoria
   * @param filtro
   * @param idOrganismo
   * @param idOrganismoComision
   * @returns
   */
  private async armarPermisosFlujoAprobacion(
    participante: ParticipanteInfoDto,
    usuarioAuditoria: string,
    filtro: string,
    idOrganismo?: string | null,
    idOrganismoComision?: string | null
  ) {
    const { idTipo, tipoPermisoDerivacion } = participante

    const destinosDerivacion: Record<string, ListaPermisosDerivacionDto> = {}

    const procesarPermisos = (
      items: any[],
      tipoPermisoDerivacion: TipoPermisosDerivacionEnum
    ) => {
      for (const item of items) {
        if (item.idUsuario === usuarioAuditoria) continue
        if (item.idCargo && item.idCargo !== idTipo) {
          const nuevoItem: ListaPermisosDerivacionDto = {
            idTipo: item.idCargo,
            tipo: tipoPermisoDerivacion,
            nombre: UtilService.armarNombreCompleto({
              nombres: item.nombresPersona,
              primerApellido: item.primerApellidoPersona,
              segundoApellido: item.segundoApellidoPersona,
            }),
            genero: item.genero,
            srcFoto: item.fotoPerfil
              ? UtilService.armarURLSegura(
                  String(process.env.URL_BACKEND),
                  `storage/foto-perfil`,
                  item.fotoPerfil
                )
              : undefined,
            titulo: item.nombreCargo,
            cargoInterino:
              item.tipoAsignacion === ParamTipoAsignacionCargo.INTERINO,
            idUsuario: item.idUsuario,
          }
          const key1 = `${nuevoItem.tipo}_${nuevoItem.idTipo}_${nuevoItem.idUsuario}`
          destinosDerivacion[key1] = nuevoItem
        }
      }
    }
    // Listar los cargos que existen en unidades
    const cargosDeUnidades =
      await this.permisoDerivacionRepositorio.obtenerPermisosHaciaUnidades(
        [idTipo],
        tipoPermisoDerivacion,
        filtro
      )
    procesarPermisos(cargosDeUnidades, TipoPermisosDerivacionEnum.CARGO)

    // Listar los cargos directos que existen
    const cargosDirectos =
      await this.permisoDerivacionRepositorio.obtenerPermisosHaciaCargos(
        [idTipo],
        tipoPermisoDerivacion,
        filtro
      )
    procesarPermisos(cargosDirectos, TipoPermisosDerivacionEnum.CARGO)

    if (
      tipoPermisoDerivacion === TipoPermisosDerivacionEnum.CARGO &&
      idOrganismo
    ) {
      // Listar los cargos de unidades origen unidad
      const cargosDeUnidadesOrigenUnidad =
        await this.permisoDerivacionRepositorio.obtenerPermisosHaciaUnidades(
          [idOrganismo],
          TipoPermisosDerivacionEnum.UNIDAD,
          filtro
        )
      procesarPermisos(
        cargosDeUnidadesOrigenUnidad,
        TipoPermisosDerivacionEnum.CARGO
      )

      // Listar los cargos directos origen unidad
      const cargosDirectosOrigenUnidad =
        await this.permisoDerivacionRepositorio.obtenerPermisosHaciaCargos(
          [idOrganismo],
          TipoPermisosDerivacionEnum.UNIDAD,
          filtro
        )
      procesarPermisos(
        cargosDirectosOrigenUnidad,
        TipoPermisosDerivacionEnum.CARGO
      )
    }

    if (idOrganismoComision) {
      // Listar los cargos de unidades origen unidad (comisión)
      const cargosDeUnidadesOrigenUnidad =
        await this.permisoDerivacionRepositorio.obtenerPermisosHaciaUnidades(
          [idOrganismoComision],
          TipoPermisosDerivacionEnum.UNIDAD,
          filtro
        )
      procesarPermisos(
        cargosDeUnidadesOrigenUnidad,
        TipoPermisosDerivacionEnum.CARGO
      )

      // Listar los cargos directos origen unidad (comisión)
      const cargosComisionOrigenUnidad =
        await this.permisoDerivacionRepositorio.obtenerPermisosHaciaCargos(
          [idOrganismoComision],
          TipoPermisosDerivacionEnum.UNIDAD,
          filtro
        )
      procesarPermisos(
        cargosComisionOrigenUnidad,
        TipoPermisosDerivacionEnum.CARGO
      )
    }

    const data = Object.keys(destinosDerivacion).map(
      (key) => destinosDerivacion[key]
    )
    return data
  }

  private async armarValorInicialDe(
    participante: ParticipanteAuditoria,
    idTipoParticipante: string, // ID ACTUAL DEL PARTICIPANTE (CARGO)
    usuarioAuditoria: string
  ) {
    if (participante.tipo === ParamTipoParticipanteHR.CARGO) {
      const usuario =
        await this.usuarioExtendidoServicio.buscarUsuarioInternoPorId(
          usuarioAuditoria
        )

      if (!usuario) {
        throw new PreconditionFailedException(
          'No sé puede crear el documento debido a que el usuario no existe o no contiene un estado valido'
        )
      }

      const cargosActivos = usuario.usuarioCargo.filter((cargo) => {
        if (cargo.fechaFinalizacion) {
          return (
            cargo.estado === UsuarioCargoEstado.ACTIVO &&
            idTipoParticipante === cargo.cargo?.id &&
            dayjs(cargo.fechaFinalizacion).isAfter(dayjs())
          )
        }
        return (
          cargo.estado === UsuarioCargoEstado.ACTIVO &&
          idTipoParticipante === cargo.cargo?.id
        )
      })

      const valores: DestinatarioDerivacionDto[] = cargosActivos.map(
        (item) => ({
          idTipo: item.cargo?.id,
          nombre: UtilService.armarNombreCompleto(usuario.persona),
          titulo: item.cargo?.nombre,
          cargoInterino:
            item.tipoAsignacion === ParamTipoAsignacionCargo.INTERINO,
          tipo: participante.tipo,
          idUsuario: usuario.id,
        })
      )

      return valores
    }
    return []
  }

  private async armarPermisosDerivacionDe(
    idRegionalPart: string,
    valorInicialDe: DestinatarioDerivacionDto[],
    filtro: string,
    usuarioAuditoria: string
  ) {
    const destinosDerivacion: Record<string, ListaPermisosDerivacionDto> = {}

    if (valorInicialDe.length > 0) {
      for (const item of valorInicialDe) {
        const nuevoItem: ListaPermisosDerivacionDto = {
          idTipo: item.idTipo,
          tipo: UtilService.obtenerTipoParticipante(item.tipo),
          nombre: item.nombre,
          cargoInterino: item.cargoInterino ? item.cargoInterino : false,
          titulo: item.titulo,
          idUsuario: usuarioAuditoria,
          srcFoto: item.fotoPerfil
            ? UtilService.armarURLSegura(
                String(process.env.URL_BACKEND),
                `storage/foto-perfil`,
                item.fotoPerfil
              )
            : undefined,
        }
        const key1 = `${nuevoItem.tipo}_${nuevoItem.idTipo}_${nuevoItem.idUsuario}`
        destinosDerivacion[key1] = nuevoItem
      }
    }

    const usuariosMismoOrganismo =
      await this.cargoServicio.obtenerCargosConUsuariosPorRegional(
        idRegionalPart,
        filtro
      )

    for (const cargo of usuariosMismoOrganismo) {
      for (const usuario of cargo.usuarioCargo) {
        if (usuario.usuario.id === usuarioAuditoria) continue

        const nuevoItem: ListaPermisosDerivacionDto = {
          idTipo: cargo.id,
          tipo: TipoPermisosDerivacionEnum.CARGO,
          nombre: `${UtilService.armarNombreCompleto(usuario.usuario.persona)}`,
          genero: usuario.usuario?.persona?.genero || undefined,
          srcFoto: usuario.usuario?.persona?.fotoPerfil
            ? UtilService.armarURLSegura(
                String(process.env.URL_BACKEND),
                `storage/foto-perfil`,
                usuario.usuario?.persona?.fotoPerfil
              )
            : undefined,
          titulo: cargo.nombre,
          cargoInterino:
            usuario.tipoAsignacion === ParamTipoAsignacionCargo.INTERINO,
          idUsuario: usuario.usuario.id,
        }
        const key1 = `${nuevoItem.tipo}_${nuevoItem.idTipo}_${nuevoItem.idUsuario}`
        destinosDerivacion[key1] = nuevoItem
      }
    }

    return Object.keys(destinosDerivacion).map((key) => destinosDerivacion[key])
  }
}
