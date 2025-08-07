import { Inject } from '@nestjs/common'
import { EntityManager } from 'typeorm'
import { BaseService } from '../../../../common/base'
import { PermisoDerivacionRepository } from '../repository'
import { CrearActualizarPermisoDerivacionDto } from '../dto/crear-permiso-derivacion.dto'
import { VentanillaRepository } from '../../ventanillas/repository'
import { TipoPermisosDerivacionEnum } from '../constant'
import { USUARIO_SISTEMA } from '../../../../common/constants'
import { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity'
import { Cargo } from '../../cargos/entity'
import { Ventanilla } from '../../ventanillas/entity'
import { cargosPorRegional } from './permiso-derivacion.service'
import { Regional } from '../../regionales/entity'
import { GestorCorrespondenciaRepository } from '../../gestores-correspondencia/repository'
import { CargoService } from '../../cargos/service'

export class PermisosInicialesVentanillaFisicaService extends BaseService {
  constructor(
    @Inject(PermisoDerivacionRepository)
    private permisoDerivacionRepositorio: PermisoDerivacionRepository,
    @Inject(VentanillaRepository)
    private ventanillaRepositorio: VentanillaRepository,
    @Inject(GestorCorrespondenciaRepository)
    private gestorCorrespondenciaRepositorio: GestorCorrespondenciaRepository,
    private cargoServicio: CargoService
  ) {
    super()
  }

  async inicializar(
    idOrganismoInicial: string,
    regionales: Regional[],
    cargosJeraquicosPorRegional: cargosPorRegional,
    transaction: EntityManager
  ) {
    // Obtener las ventanillas fisicas activas
    // ORIGEN: Obtener todas las ventanillas físicas activas, excluyendo a ventanilla digital
    const ventanillasFisicas =
      await this.ventanillaRepositorio.listarTodasVentanillas(
        false,
        transaction
      )

    // a) Derivar a jefes de primer nivel de todas las regionales
    await this.permitirDerivarATodosJefesDeRegionales(
      ventanillasFisicas,
      idOrganismoInicial,
      transaction
    )

    // b) Derivar Jefes de mi/su regional
    for (const regional of regionales) {
      await this.permitirDerivarJefesDeSuRegional(
        ventanillasFisicas,
        cargosJeraquicosPorRegional[regional.id],
        transaction
      )
    }

    // c) Derivar al gestor de su regional de cada ventanilla activa
    for (const ventanillaFisica of ventanillasFisicas) {
      const gestorCorrespondencia =
        await this.gestorCorrespondenciaRepositorio.buscarPorIdRegional(
          ventanillaFisica.regional.id,
          transaction
        )
      if (!gestorCorrespondencia) {
        continue
      }
      const permiso: CrearActualizarPermisoDerivacionDto = {
        origenId: ventanillaFisica.id,
        origenTipo: TipoPermisosDerivacionEnum.VENTANILLA,
        destinoId: gestorCorrespondencia.id,
        destinoTipo: TipoPermisosDerivacionEnum.GESTOR_CORRESPONDENCIA,
      }
      const existePermiso =
        await this.permisoDerivacionRepositorio.buscarPermiso(
          ventanillaFisica.id,
          TipoPermisosDerivacionEnum.VENTANILLA,
          gestorCorrespondencia.id,
          TipoPermisosDerivacionEnum.GESTOR_CORRESPONDENCIA,
          transaction
        )

      if (!existePermiso) {
        await this.permisoDerivacionRepositorio.crearPermisos(
          permiso,
          USUARIO_SISTEMA,
          transaction
        )
      }
    }
  }

  /**
   * permitira derivar a todos los jefes regionales de primer nivel
   * @param ventanillasFisicas
   * @param idOrganismoInicial
   * @param transaction
   */
  private async permitirDerivarATodosJefesDeRegionales(
    ventanillasFisicas: Ventanilla[],
    idOrganismoInicial: string,
    transaction: EntityManager
  ) {
    const permisos: CrearActualizarPermisoDerivacionDto[] = []

    // DESTINO: Obtener todos los cargos jerarquicos de primer nivel de todas las regionales
    const cargos =
      await this.cargoServicio.obtenerCargosJerarquicosSoloDePrimerNivel(
        idOrganismoInicial,
        transaction
      )
    // Emparejar
    for (const ventanillaFisica of ventanillasFisicas) {
      for (const cargoDestino of cargos) {
        const existePermiso =
          await this.permisoDerivacionRepositorio.buscarPermiso(
            ventanillaFisica.id,
            TipoPermisosDerivacionEnum.VENTANILLA,
            cargoDestino.id,
            TipoPermisosDerivacionEnum.CARGO,
            transaction
          )
        if (!existePermiso) {
          permisos.push({
            origenId: ventanillaFisica.id,
            origenTipo: TipoPermisosDerivacionEnum.VENTANILLA,
            destinoId: cargoDestino.id,
            destinoTipo: TipoPermisosDerivacionEnum.CARGO,
          })
        }
      }
    }
    if (permisos.length > 0) {
      await this.permisoDerivacionRepositorio.crearMultiplesPermisos(
        permisos,
        USUARIO_SISTEMA,
        transaction
      )
    }
  }

  /**
   *
   * @param ventanillasFisicas
   * @param cargosJeraquicosPorRegional
   * @param transaction
   */
  private async permitirDerivarJefesDeSuRegional(
    ventanillasFisicas: Ventanilla[],
    cargosJeraquicosPorRegional: QueryDeepPartialEntity<Cargo>[],
    transaction: EntityManager
  ) {
    const permisos: CrearActualizarPermisoDerivacionDto[] = []

    // Emparejar la comunicación entre los cargos del organismo(cargo <-> cargo)
    for (const ventanillaOrigen of ventanillasFisicas) {
      // Asociar con los cargos jeraquicos
      for (const cargoJerarquico of cargosJeraquicosPorRegional) {
        if (!cargoJerarquico.id) {
          continue
        }
        const existePermiso =
          await this.permisoDerivacionRepositorio.buscarPermiso(
            ventanillaOrigen.id,
            TipoPermisosDerivacionEnum.VENTANILLA,
            cargoJerarquico.id as string,
            TipoPermisosDerivacionEnum.CARGO,
            transaction
          )
        if (!existePermiso) {
          permisos.push({
            origenId: ventanillaOrigen.id,
            origenTipo: TipoPermisosDerivacionEnum.VENTANILLA,
            destinoId: cargoJerarquico.id as string,
            destinoTipo: TipoPermisosDerivacionEnum.CARGO,
          })
        }
      }
    }
    if (permisos.length > 0) {
      await this.permisoDerivacionRepositorio.crearMultiplesPermisos(
        permisos,
        USUARIO_SISTEMA,
        transaction
      )
    }
  }
}
