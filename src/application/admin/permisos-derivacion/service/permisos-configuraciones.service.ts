import { Inject, Injectable } from '@nestjs/common'
import { EntityManager } from 'typeorm'
import { BaseService } from '../../../../common/base'
import { PermisoDerivacionRepository } from '../repository'
import { TipoPermisosDerivacionEnum } from '../constant'
import { VENTANILLA_DIGITAL } from '../../../../common/constants'
import { PermisoVentanillaDigitalDto } from '../dto/permiso-ventanilla-digital.dto'
import { ListaPermisosDerivacionDto } from '../dto'
import { ParamTipoAsignacionCargo } from '../../../../common/constants/parametro.enum'
import { UtilService } from '../../../../common/lib/util.service'

export type PermisoConfigCargoType = {
  idCargo: string
  nombresPersona: string
  primerApellidoPersona: string
  segundoApellidoPersona: string
  tipoAsignacion: string
  nombreCargo: string
  idUsuario: string
  fotoPerfil?: string | null
  genero?: string | null
  srcFoto?: string | null
}

@Injectable()
export class PermisosConfiguracionesService extends BaseService {
  constructor(
    @Inject(PermisoDerivacionRepository)
    private permisoDerivacionRepositorio: PermisoDerivacionRepository
  ) {
    super()
  }

  /**
   * Devuelve opciones de derivación para el usuario de ventanilla digital
   * @param transaction
   */
  async opcionesParaVentanillaDigital(transaction?: EntityManager) {
    const op = async (transaction: EntityManager) => {
      const destinosDerivacion: Record<string, PermisoVentanillaDigitalDto> = {}
      const cargosDeUnidades =
        await this.permisoDerivacionRepositorio.obtenerPermisosHaciaUnidades(
          [VENTANILLA_DIGITAL],
          TipoPermisosDerivacionEnum.VENTANILLA_DIGITAL,
          undefined,
          transaction
        )
      for (const item of cargosDeUnidades) {
        if (item.idCargo) {
          const nuevoItem: PermisoVentanillaDigitalDto = {
            idTipo: item.idCargo,
            idUsuario: item.idUsuario,
            nombre: item.nombreCargo,
            tipo: TipoPermisosDerivacionEnum.CARGO,
            cargoInterino:
              item.tipoAsignacion === ParamTipoAsignacionCargo.INTERINO,
          }
          const key1 = `${nuevoItem.tipo}_${nuevoItem.idTipo}_${nuevoItem.tipo}`
          destinosDerivacion[key1] = nuevoItem
        }
      }
      const cargosDirectos =
        await this.permisoDerivacionRepositorio.obtenerPermisosHaciaCargos(
          [VENTANILLA_DIGITAL],
          TipoPermisosDerivacionEnum.VENTANILLA_DIGITAL,
          undefined,
          transaction
        )
      for (const item of cargosDirectos) {
        if (item.idCargo) {
          const nuevoItem: PermisoVentanillaDigitalDto = {
            idTipo: item.idCargo,
            nombre: item.nombreCargo,
            idUsuario: item.idUsuario,
            tipo: TipoPermisosDerivacionEnum.CARGO,
            cargoInterino:
              item.tipoAsignacion === ParamTipoAsignacionCargo.INTERINO,
          }
          const key1 = `${nuevoItem.tipo}_${nuevoItem.idTipo}_${nuevoItem.tipo}`
          destinosDerivacion[key1] = nuevoItem
        }
      }
      const ventanillasFisicas =
        await this.permisoDerivacionRepositorio.obtenerPermisosHaciaVentanillasFisicas(
          [VENTANILLA_DIGITAL],
          TipoPermisosDerivacionEnum.VENTANILLA_DIGITAL,
          undefined,
          transaction
        )
      for (const item of ventanillasFisicas) {
        if (item.idVentanilla) {
          const nuevoItem: PermisoVentanillaDigitalDto = {
            idTipo: item.idVentanilla,
            nombre: item.nombreVentanilla,
            idUsuario: null,
            tipo: TipoPermisosDerivacionEnum.VENTANILLA,
          }
          const key1 = `${nuevoItem.tipo}_${nuevoItem.idTipo}_${nuevoItem.tipo}`
          destinosDerivacion[key1] = nuevoItem
        }
      }
      const gestoresCorrespondencia =
        await this.permisoDerivacionRepositorio.obtenerPermisosHaciaGestoresCorrespondencia(
          [VENTANILLA_DIGITAL],
          TipoPermisosDerivacionEnum.VENTANILLA_DIGITAL,
          undefined,
          transaction
        )
      for (const item of gestoresCorrespondencia) {
        if (item.idGestorCorrespondencia) {
          const nuevoItem: PermisoVentanillaDigitalDto = {
            idTipo: item.idGestorCorrespondencia,
            idUsuario: null,
            nombre: item.nombreGestorCorrespondencia,
            tipo: TipoPermisosDerivacionEnum.GESTOR_CORRESPONDENCIA,
          }
          const key1 = `${nuevoItem.tipo}_${nuevoItem.idTipo}_${nuevoItem.tipo}`
          destinosDerivacion[key1] = nuevoItem
        }
      }
      return Object.keys(destinosDerivacion).map(
        (key) => destinosDerivacion[key]
      )
    }

    return transaction
      ? await op(transaction)
      : await this.permisoDerivacionRepositorio.runTransaction(op)
  }

  /**
   * Devuelve opciones de derivación que tenga el tipo de permiso
   * @param idTipoPermisoDerivacion id del tipo de permiso
   * @param tipoPermisosDerivacion tipo de permiso
   * @param idUsuarioExcluir id del usuario a excluir en los permisos para evitar duplicidad
   * @param idOrganismoComision id del organismo de comisión
   * @param filtro filtro de búsqueda
   * @param transaction
   */
  async opcionesDerivacionPorTipo(
    idTipoPermisoDerivacion: string[],
    tipoPermisosDerivacion: TipoPermisosDerivacionEnum,
    idUsuarioExcluir: string,
    idOrganismoComision?: string,
    filtro?: string,
    transaction?: EntityManager
  ) {
    const op = async (transaction: EntityManager) => {
      let idOrganismos: string[] | undefined = undefined
      if (tipoPermisosDerivacion === TipoPermisosDerivacionEnum.CARGO) {
        const organismo =
          await this.permisoDerivacionRepositorio.obtenerIdOrganismoPorIdCargo(
            idTipoPermisoDerivacion,
            transaction
          )
        idOrganismos = organismo.map((item) => item.idOrganismo)
      }
      const destinosDerivacion: Record<string, ListaPermisosDerivacionDto> = {}

      //Listar los cargos que existen en unidades
      const cargosDeUnidades =
        await this.permisoDerivacionRepositorio.obtenerPermisosHaciaUnidades(
          idTipoPermisoDerivacion,
          tipoPermisosDerivacion,
          filtro,
          transaction
        )

      this.procesarPermisosCargos(
        cargosDeUnidades,
        idTipoPermisoDerivacion,
        tipoPermisosDerivacion,
        idUsuarioExcluir,
        destinosDerivacion
      )

      //Listar los cargos directos que existen
      const cargosDirectos =
        await this.permisoDerivacionRepositorio.obtenerPermisosHaciaCargos(
          idTipoPermisoDerivacion,
          tipoPermisosDerivacion,
          filtro,
          transaction
        )

      this.procesarPermisosCargos(
        cargosDirectos,
        idTipoPermisoDerivacion,
        tipoPermisosDerivacion,
        idUsuarioExcluir,
        destinosDerivacion
      )

      //Listar permisos de las ventanillas
      const ventanillasFisicas =
        await this.permisoDerivacionRepositorio.obtenerPermisosHaciaVentanillasFisicas(
          idTipoPermisoDerivacion,
          tipoPermisosDerivacion,
          filtro,
          transaction
        )

      this.procesarPermisosVentanillaGestor(
        ventanillasFisicas,
        TipoPermisosDerivacionEnum.VENTANILLA,
        tipoPermisosDerivacion === TipoPermisosDerivacionEnum.VENTANILLA
          ? idTipoPermisoDerivacion
          : undefined,
        destinosDerivacion
      )

      //Listar permisos de gestoresCorrespondencia
      const gestoresCorrespondencia =
        await this.permisoDerivacionRepositorio.obtenerPermisosHaciaGestoresCorrespondencia(
          idTipoPermisoDerivacion,
          tipoPermisosDerivacion,
          filtro,
          transaction
        )

      this.procesarPermisosVentanillaGestor(
        gestoresCorrespondencia,
        TipoPermisosDerivacionEnum.GESTOR_CORRESPONDENCIA,
        tipoPermisosDerivacion ===
          TipoPermisosDerivacionEnum.GESTOR_CORRESPONDENCIA
          ? idTipoPermisoDerivacion
          : undefined,
        destinosDerivacion
      )

      //solo para cuando el tipo de origen es CARGO
      if (idOrganismos) {
        const tipoUnidad = TipoPermisosDerivacionEnum.UNIDAD
        //Listar permisos de gestoresCorrespondencia de origen UNIDAD
        const cargosDeUnidadesOrigenUnidad =
          await this.permisoDerivacionRepositorio.obtenerPermisosHaciaUnidades(
            idOrganismos,
            tipoUnidad,
            filtro,
            transaction
          )
        this.procesarPermisosCargos(
          cargosDeUnidadesOrigenUnidad,
          idTipoPermisoDerivacion,
          tipoPermisosDerivacion,
          idUsuarioExcluir,
          destinosDerivacion
        )
        //Listar permisos cargos directos de origen UNIDAD
        const cargosDirectosOrigenUnidad =
          await this.permisoDerivacionRepositorio.obtenerPermisosHaciaCargos(
            idOrganismos,
            tipoUnidad,
            filtro,
            transaction
          )
        this.procesarPermisosCargos(
          cargosDirectosOrigenUnidad,
          idTipoPermisoDerivacion,
          tipoPermisosDerivacion,
          idUsuarioExcluir,
          destinosDerivacion
        )
        //Listar permisos de ventanillas fisicas de origen UNIDAD
        const ventanillasFisicasOrigienUnidad =
          await this.permisoDerivacionRepositorio.obtenerPermisosHaciaVentanillasFisicas(
            idOrganismos,
            tipoUnidad,
            filtro,
            transaction
          )
        this.procesarPermisosVentanillaGestor(
          ventanillasFisicasOrigienUnidad,
          TipoPermisosDerivacionEnum.VENTANILLA,
          idTipoPermisoDerivacion,
          destinosDerivacion
        )
        //Listar permisos de Gestor de Correspondencia de origen UNIDAD
        const gestoresCorrespondencia =
          await this.permisoDerivacionRepositorio.obtenerPermisosHaciaGestoresCorrespondencia(
            idOrganismos,
            tipoUnidad,
            filtro,
            transaction
          )
        this.procesarPermisosVentanillaGestor(
          gestoresCorrespondencia,
          TipoPermisosDerivacionEnum.GESTOR_CORRESPONDENCIA,
          idTipoPermisoDerivacion,
          destinosDerivacion
        )

        //Listar permisos cargos por comision de origen UNIDAD
        if (idOrganismoComision) {
          const tipoUnidad = TipoPermisosDerivacionEnum.UNIDAD
          //Listar permisos de gestoresCorrespondencia de origen UNIDAD (comisión)
          const cargosDeUnidadesOrigenUnidad =
            await this.permisoDerivacionRepositorio.obtenerPermisosHaciaUnidades(
              [idOrganismoComision],
              tipoUnidad,
              filtro,
              transaction
            )
          this.procesarPermisosCargos(
            cargosDeUnidadesOrigenUnidad,
            idTipoPermisoDerivacion,
            tipoPermisosDerivacion,
            idUsuarioExcluir,
            destinosDerivacion
          )

          //Listar permisos cargos directos de origen UNIDAD (comisión)
          const cargosDirectosOrigenUnidad =
            await this.permisoDerivacionRepositorio.obtenerPermisosHaciaCargos(
              [idOrganismoComision],
              tipoUnidad,
              filtro,
              transaction
            )
          this.procesarPermisosCargos(
            cargosDirectosOrigenUnidad,
            idTipoPermisoDerivacion,
            tipoPermisosDerivacion,
            idUsuarioExcluir,
            destinosDerivacion
          )
        }
      }

      return Object.keys(destinosDerivacion).map(
        (key) => destinosDerivacion[key]
      )
    }

    return transaction
      ? await op(transaction)
      : await this.permisoDerivacionRepositorio.runTransaction(op)
  }

  private procesarPermisosCargos = (
    cargos: PermisoConfigCargoType[],
    idTipoPermisoDerivacion: string[],
    tipoPermisosDerivacion: TipoPermisosDerivacionEnum,
    idUsuarioExcluir: string | undefined,
    destinosDerivacion: Record<string, ListaPermisosDerivacionDto>
  ) => {
    for (const item of cargos) {
      // Verificar que un cargo NO pueda verse ni derivarse asi mismo (CargoA -> CargoA)
      // Esto solo aplica cuando origen es de tipo CARGO, caso contrario se omite esa condición
      const reglaMismoCargo =
        tipoPermisosDerivacion === TipoPermisosDerivacionEnum.CARGO
          ? !idTipoPermisoDerivacion.includes(item.idCargo)
          : true

      // Iterar los cargos
      if (
        reglaMismoCargo &&
        item.idCargo &&
        item.idUsuario !== idUsuarioExcluir
      ) {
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
          genero: item.genero || undefined,
          fotoPerfil: item.fotoPerfil || undefined,
          srcFoto: item.fotoPerfil
            ? UtilService.armarURLSegura(
                String(process.env.URL_BACKEND),
                `storage/foto-perfil`,
                item.fotoPerfil
              )
            : undefined,
        }
        const key1 = `${nuevoItem.titulo}_${nuevoItem.tipo}_${nuevoItem.idTipo}_${nuevoItem.idUsuario}`
        destinosDerivacion[key1] = nuevoItem
      }
    }
  }

  private procesarPermisosVentanillaGestor = (
    items: any[],
    tipoPermiso: TipoPermisosDerivacionEnum,
    idPermisoExcluir: string[] | undefined,
    destinosDerivacion: Record<string, ListaPermisosDerivacionDto>
  ): void => {
    for (const item of items) {
      if (
        (item.idVentanilla || item.idGestorCorrespondencia) &&
        ((!idPermisoExcluir?.includes(item.idVentanilla) &&
          tipoPermiso === TipoPermisosDerivacionEnum.VENTANILLA) ||
          (!idPermisoExcluir?.includes(item.idGestorCorrespondencia) &&
            tipoPermiso === TipoPermisosDerivacionEnum.GESTOR_CORRESPONDENCIA))
      ) {
        const nuevoItem: ListaPermisosDerivacionDto = {
          idTipo: item.idVentanilla || item.idGestorCorrespondencia,
          tipo: tipoPermiso,
          nombre: item.nombreVentanilla || item.nombreGestorCorrespondencia,
          cargoInterino: false,
          titulo:
            tipoPermiso === TipoPermisosDerivacionEnum.VENTANILLA
              ? TipoPermisosDerivacionEnum.VENTANILLA
              : 'Gestor de correspondencia',
        }
        const key1 = `${nuevoItem.titulo}_${nuevoItem.tipo}_${nuevoItem.idTipo}_${nuevoItem.idUsuario}`
        destinosDerivacion[key1] = nuevoItem
      }
    }
  }
}
