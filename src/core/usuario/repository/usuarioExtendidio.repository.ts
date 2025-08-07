import { Usuario, UsuarioEstado } from '../entity/usuario.entity'
import { Status, USUARIO_SISTEMA } from '../../../common/constants'
import { FiltrosUsuarioDto } from '../dto/filtros-usuario.dto'
import { Injectable } from '@nestjs/common'
import {
  Brackets,
  DataSource,
  EntityManager,
  Not,
  SelectQueryBuilder,
} from 'typeorm'
import {
  UsuarioGestorCorrespondenciaEstado,
  UsuarioSecretarioEstado,
  UsuarioVentanillaEstado,
} from '../../../application/admin/usuarios-internos/constant'
import {
  CargoEstado,
  UsuarioCargoEstado,
} from '../../../application/admin/cargos/constant'
import {
  ComisionUsuarioEstado,
  OrganismoEstado,
} from '../../../application/admin/organismos/constant'
import {
  UsuarioRol,
  UsuarioRolEstado,
} from '../../authorization/entity/usuario-rol.entity'
import { RolEstado } from '../../authorization/entity/rol.entity'
import { GrupoParam } from '../../../common/constants/parametro.enum'
import { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity'
import { UsuarioJustificacion } from '../../../application/admin/usuarios-internos/entity/usuario-justificacion.entity'

@Injectable()
export class UsuarioExtendidoRepository {
  constructor(private dataSource: DataSource) {}

  async buscarAsignacionUsuarioRol(
    idUsuario: string,
    idRol: string,
    transaction?: EntityManager
  ) {
    return await (transaction || this.dataSource)
      .getRepository(UsuarioRol)
      .findOne({ where: { idUsuario, idRol } })
  }

  async buscarAsignacionUsuarioRolPorId(
    idUsuarioRol: string,
    transaction?: EntityManager
  ) {
    return await (transaction || this.dataSource)
      .getRepository(UsuarioRol)
      .findOne({ where: { id: idUsuarioRol } })
  }

  async activarAsignacionUsuarioRol(
    idUsuarioRol: string,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    await (transaction || this.dataSource).getRepository(UsuarioRol).update(
      { id: idUsuarioRol },
      {
        estado: UsuarioRolEstado.ACTIVE,
        usuarioModificacion: usuarioAuditoria,
      }
    )
  }

  async inactivarAsignacionUsuarioRol(
    idUsuarioRol: string,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    await (transaction || this.dataSource).getRepository(UsuarioRol).update(
      { id: idUsuarioRol },
      {
        estado: UsuarioRolEstado.INACTIVE,
        usuarioModificacion: usuarioAuditoria,
      }
    )
  }

  async crearUsuarioRol(
    datos: {
      idUsuario: string
      idRol: string
    },
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosGuardar: QueryDeepPartialEntity<UsuarioRol> = new UsuarioRol({
      idUsuario: datos.idUsuario,
      idRol: datos.idRol,
      usuarioCreacion: usuarioAuditoria,
    })
    const repo = (transaction || this.dataSource).getRepository(UsuarioRol)
    const insertResult = await repo.insert(datosGuardar)
    const idRegistro: string = insertResult.identifiers[0].id
    return { id: idRegistro }
  }

  async listarUsuariosInternos(paginacionQueryDto: FiltrosUsuarioDto) {
    const {
      limite,
      saltar,
      nroDocumento,
      filtro,
      rol,
      orden,
      sentido,
      idOrganismo,
      regional,
      idsRolLista,
      idsOrganismoLista,
      idsCargoLista,
      idCargo,
      usuario,
      estado,
    } = paginacionQueryDto

    const query = this.dataSource
      .getRepository(Usuario)
      .createQueryBuilder('usuario')
      .innerJoinAndSelect(
        'usuario.usuarioRol',
        'usuarioRol',
        'usuarioRol.estado = :estadoUR',
        { estadoUR: UsuarioRolEstado.ACTIVE }
      )
      .innerJoinAndSelect('usuarioRol.rol', 'rol', 'rol.estado = :estadoRol', {
        estadoRol: RolEstado.ACTIVE,
      })
      .innerJoinAndSelect('usuario.persona', 'persona')
      .leftJoinAndSelect(
        'usuario.usuarioSecretario',
        'usuarioSecretario',
        'usuarioSecretario.estado = :estadoUS',
        { estadoUS: UsuarioSecretarioEstado.ACTIVO }
      )
      .leftJoinAndSelect(
        'usuarioSecretario.cargoSecretario',
        'cargoSecretario',
        'cargoSecretario.estado = :estadoCS',
        { estadoCS: CargoEstado.ACTIVO }
      )
      .leftJoinAndSelect(
        'usuario.usuarioCargo',
        'usuarioCargo',
        'usuarioCargo.estado IN (:...estadoUC)',
        {
          estadoUC: [
            UsuarioCargoEstado.ACTIVO,
            UsuarioCargoEstado.PENDIENTE,
            UsuarioCargoEstado.AUSENTE,
          ],
        }
      )
      .leftJoinAndSelect('usuarioCargo.cargo', 'cargo')
      .leftJoinAndSelect('cargo.organismo', 'organismo')

    if (regional) {
      query.leftJoinAndSelect(
        'organismo.organismoRegional',
        'organismoRegional',
        'organismoRegional.idRegional = :idRegional',
        { idRegional: regional }
      )
    }

    query
      .leftJoinAndSelect(
        'usuario.usuarioGestorList',
        'usuarioGestorList',
        'usuarioGestorList.estado = :estadoUGC',
        { estadoUGC: UsuarioGestorCorrespondenciaEstado.ACTIVO }
      )
      .leftJoinAndSelect(
        'usuarioGestorList.gestorCorrespondencia',
        'gestorCorrespondencia'
      )
      .leftJoinAndSelect(
        'usuario.usuarioVentanillaList',
        'usuarioVentanillaList',
        'usuarioVentanillaList.estado = :estadoUV',
        { estadoUV: UsuarioVentanillaEstado.ACTIVO }
      )
      .leftJoinAndSelect('usuarioVentanillaList.ventanilla', 'ventanilla')
      .leftJoinAndSelect(
        'usuario.usuarioComision',
        'usuarioComision',
        'usuarioComision.estado = :estadoUCo',
        { estadoUCo: ComisionUsuarioEstado.ACTIVO }
      )
      .leftJoinAndSelect('usuarioComision.organismo', 'organismoComision')

    let camposSelect: string[] = [
      'usuario.id',
      'usuario.estado',
      'usuario.justificacionCambioEstado',
      'usuarioRol.id',
      'usuarioRol.idRol',
      'usuarioRol.idUsuario',
      'rol.id',
      'rol.rol',
      'rol.nombre',
      'persona.nroDocumento',
      'persona.nombres',
      'persona.genero',
      'persona.primerApellido',
      'persona.segundoApellido',
      'persona.fechaNacimiento',
      'persona.tipoDocumento',
      'persona.fotoPerfil',
      'usuarioSecretario.id',
      'usuarioSecretario.estado',
      'cargoSecretario.id',
      'cargoSecretario.nombre',
      'usuarioCargo.id',
      'usuarioCargo.tipoAsignacion',
      'usuarioCargo.estado',
      'usuarioCargo.fechaInicio',
      'usuarioCargo.fechaFin',
      'cargo.id',
      'cargo.nombre',
      'cargo.numeroAsignacion',
      'cargo.estado',
      'organismo.id',
      'organismo.nombre',
      'organismo.estado',
      // 'regional.id',
      // 'regional.nombre',
      'usuarioGestorList.id',
      'usuarioGestorList.estado',
      'gestorCorrespondencia.id',
      'gestorCorrespondencia.nombre',
      'gestorCorrespondencia.gestorSalida',
      'usuarioVentanillaList.id',
      'usuarioVentanillaList.estado',
      'ventanilla.id',
      'ventanilla.nombre',
      'usuarioComision.id',
      'usuarioComision.idOrganismo',
      'usuarioComision.fechaInicio',
      'usuarioComision.fechaFin',
      'usuarioComision.estado',
      'organismoComision.id',
      'organismoComision.nombre',
    ]

    if (regional) {
      camposSelect = camposSelect.concat([
        'organismoRegional.id',
        'organismoRegional.idRegional',
      ])
    }

    query
      .select(camposSelect)
      .andWhere(`usuario.id != :idUsuarioSistema`, {
        idUsuarioSistema: USUARIO_SISTEMA,
      })
      .take(limite)
      .skip(saltar)

    switch (orden) {
      case 'nroDocumento':
        query.addOrderBy('persona.nroDocumento', sentido)
        break
      case 'nombres':
        query.addOrderBy('persona.primerApellido', sentido)
        query.addOrderBy('persona.segundoApellido', sentido)
        query.addOrderBy('persona.nombres', sentido)
        break
      case 'usuario':
        query.addOrderBy('usuario.usuario', sentido)
        break
      case 'rol':
        query.addOrderBy('rol.rol', sentido)
        break
      case 'estado':
        query.addOrderBy('usuario.estado', sentido)
        break
      default:
        query.addOrderBy('usuario.id', 'ASC')
    }

    if (rol) {
      query.andWhere((qb) => {
        const subQuery = qb
          .subQuery()
          .from(UsuarioRol, 'usuarioRol')
          .select('usuarioRol.idUsuario')
          .where('usuarioRol.idRol IN (:...roles)', { roles: rol })
          .andWhere('usuarioRol.estado = :estadoUsuarioRolSubQuery', {
            estadoUsuarioRolSubQuery: Status.ACTIVE,
          })
          .getQuery()
        return 'usuario.id IN ' + subQuery
      })
    }

    if (idsRolLista && idsRolLista.length > 0) {
      query.andWhere((qb) => {
        const subQuery = qb
          .subQuery()
          .from(UsuarioRol, 'usuarioRol')
          .select('usuarioRol.idUsuario')
          .where('usuarioRol.idRol IN (:...roles)', { roles: idsRolLista })
          .andWhere('usuarioRol.estado = :estadoUsuarioRolSubQuery', {
            estadoUsuarioRolSubQuery: Status.ACTIVE,
          })
          .getQuery()
        return 'usuario.id IN ' + subQuery
      })
    }

    if (filtro) {
      this.whereUnaccent(
        query,
        `CONCAT(persona.nombres, ' ', persona.primerApellido, ' ', persona.segundoApellido)`,
        `%${filtro}%`,
        'filtro'
      )
    }

    if (nroDocumento) {
      query.andWhere(`persona.nroDocumento ILIKE :nroDocumento`, {
        nroDocumento: `%${nroDocumento}%`,
      })
    }

    if (idOrganismo) {
      query.andWhere('organismo.id = :idOrganismo', { idOrganismo })
    }

    if (idsOrganismoLista && idsOrganismoLista.length > 0) {
      query.andWhere(
        new Brackets((qb) => {
          qb.orWhere('organismo.id IN (:...idsOrganismos)', {
            idsOrganismos: idsOrganismoLista,
          })
        })
      )
    }

    if (idCargo) {
      query.andWhere('cargo.id = :idCargo', { idCargo })
    }

    if (idsCargoLista && idsCargoLista.length > 0) {
      query.andWhere(
        new Brackets((qb) => {
          qb.orWhere('cargo.id IN (:...idsCargos)', {
            idsCargos: idsCargoLista,
          })
        })
      )
    }

    if (estado) {
      query.andWhere('usuario.estado = :estadoUsuario', {
        estadoUsuario: estado,
      })
    }

    query.andWhere('usuario.estado NOT IN (:...excluirEstado)', {
      excluirEstado: [UsuarioEstado.BAJA],
    })

    if (usuario) {
      this.whereUnaccent(
        query,
        "CONCAT(persona.nombres, ' ', persona.primerApellido, ' ', persona.segundoApellido)",
        usuario,
        'usuario'
      )
    }

    if (regional) {
      query.andWhere(
        '(usuarioCargo.id IS NULL OR cargo.id IS NULL OR organismo.id IS NULL OR organismoRegional.idRegional = :idRegional2)',
        { idRegional2: regional }
      )
    }

    return await query.getManyAndCount()
  }

  async listarUsuariosInternosRegional(paginacionQueryDto: FiltrosUsuarioDto) {
    const { limite, saltar, regional, idsRegionalLista, usuarioFiltro } =
      paginacionQueryDto

    const query = this.dataSource
      .getRepository(Usuario)
      .createQueryBuilder('usuario')
      .innerJoinAndSelect(
        'usuario.usuarioRol',
        'usuarioRol',
        'usuarioRol.estado = :estadoUR',
        { estadoUR: UsuarioRolEstado.ACTIVE }
      )
      .innerJoinAndSelect('usuarioRol.rol', 'rol', 'rol.estado = :estadoRol', {
        estadoRol: RolEstado.ACTIVE,
      })
      .innerJoinAndSelect('usuario.persona', 'persona')
      .leftJoinAndSelect(
        'usuario.usuarioCargo',
        'usuarioCargo',
        'usuarioCargo.estado = :estado',
        { estado: UsuarioCargoEstado.ACTIVO }
      )
      .leftJoinAndSelect(
        'usuarioCargo.cargo',
        'cargo',
        'cargo.estado = :estado',
        { estado: CargoEstado.ACTIVO }
      )
      .leftJoinAndSelect(
        'cargo.organismo',
        'organismo',
        'organismo.estado = :estado',
        { estado: OrganismoEstado.ACTIVO }
      )
      .leftJoinAndSelect('organismo.organismoRegional', 'or2')
      .select([
        'usuario.id',
        'usuario.estado',
        'persona.nroDocumento',
        'persona.nombres',
        'persona.primerApellido',
        'persona.segundoApellido',
        'persona.fechaNacimiento',
        'persona.tipoDocumento',
        'organismo.id',
        'organismo.nombre',
        'or2.id',
      ])
      .take(limite)
      .skip(saltar)

    if (regional) {
      query.andWhere('or2.idRegional = :regional', {
        regional: regional,
      })
    }
    if (idsRegionalLista) {
      query.andWhere(`or2.idRegional IN (:...idsRegionalLista)`, {
        idsRegionalLista: idsRegionalLista,
      })
    }

    if (usuarioFiltro) {
      this.whereUnaccent(
        query,
        `CONCAT(persona.nombres, ' ', persona.primerApellido, ' ', persona.segundoApellido)`,
        `%${usuarioFiltro}%`,
        'filtro'
      )
    }

    return await query.getManyAndCount()
  }

  public whereUnaccent(
    query: SelectQueryBuilder<any>,
    campo: string,
    filtro: string,
    alias: string
  ): SelectQueryBuilder<any> {
    return query.andWhere(
      new Brackets((qb) => {
        qb.orWhere(
          `${process.env.DB_SCHEMA}.custom_unaccent(${campo}) ilike ${process.env.DB_SCHEMA}.custom_unaccent(:${alias})`,
          {
            [alias]: `%${filtro}%`,
          }
        )
        qb.orWhere(
          `to_tsvector('spanish', ${process.env.DB_SCHEMA}.custom_unaccent(${campo})) @@ plainto_tsquery('spanish', ${process.env.DB_SCHEMA}.custom_unaccent(:${alias}))`,
          {
            [alias]: `%${filtro}%`,
          }
        )
      })
    )
  }

  async obtenerInfoPersona(idUsuario: string, transaction?: EntityManager) {
    const query = (
      transaction?.getRepository(Usuario) ??
      this.dataSource.getRepository(Usuario)
    )
      .createQueryBuilder('usuario')
      .innerJoinAndSelect('usuario.persona', 'persona')
      .select([
        'usuario.id',
        'persona.id',
        'persona.nroDocumento',
        'persona.nombres',
        'persona.primerApellido',
        'persona.segundoApellido',
      ])
      .andWhere(`usuario.id = :idUsuario`, {
        idUsuario: idUsuario,
      })
      .andWhere('usuario.estado = :estado', {
        estado: UsuarioEstado.ACTIVE,
      })
    return await query.getOne()
  }

  async buscarUsuarioInternoPorId(
    idUsuario: string,
    transaction?: EntityManager
  ) {
    const query = (
      transaction?.getRepository(Usuario) ??
      this.dataSource.getRepository(Usuario)
    )
      .createQueryBuilder('usuario')
      .innerJoinAndSelect(
        'usuario.usuarioRol',
        'usuarioRol',
        'usuarioRol.estado = :estadoUR',
        {
          estadoUR: UsuarioRolEstado.ACTIVE,
        }
      )
      .innerJoinAndSelect('usuarioRol.rol', 'rol', 'rol.estado = :estadoRol', {
        estadoRol: RolEstado.ACTIVE,
      })
      .innerJoinAndSelect('usuario.persona', 'persona')
      .leftJoinAndSelect('persona.ciudadanoEntidadList', 'ciudadanoEntidadList')
      .leftJoinAndSelect('ciudadanoEntidadList.entidad', 'entidad')
      .leftJoinAndSelect('usuario.usuarioSecretario', 'usuarioSecretario')
      .leftJoinAndSelect('usuarioSecretario.cargoSecretario', 'cargoSecretario')
      .leftJoinAndSelect(
        'usuario.usuarioCargo',
        'usuarioCargo',
        'usuarioCargo.estado IN (:...estadoUC)',
        {
          estadoUC: [
            UsuarioCargoEstado.ACTIVO,
            UsuarioCargoEstado.PENDIENTE,
            UsuarioCargoEstado.AUSENTE,
          ],
        }
      )
      .leftJoinAndSelect(
        'usuarioCargo.paramTipoAsignacion',
        'paramTipoAsignacion',
        'paramTipoAsignacion.grupo = :grupoTAC',
        { grupoTAC: GrupoParam.TIPO_ASIGNACION_CARGO }
      )
      .leftJoinAndSelect('usuarioCargo.cargo', 'cargo')
      .leftJoinAndSelect('cargo.organismo', 'organismo')
      .leftJoinAndSelect('organismo.organismoRegional', 'organismoRegional')
      .leftJoinAndSelect('organismoRegional.regional', 'regional')
      .leftJoinAndSelect('usuario.usuarioGestorList', 'usuarioGestorList')
      .leftJoinAndSelect(
        'usuarioGestorList.gestorCorrespondencia',
        'gestorCorrespondencia'
      )
      .leftJoinAndSelect(
        'usuario.usuarioVentanillaList',
        'usuarioVentanillaList'
      )
      .leftJoinAndSelect('usuarioVentanillaList.ventanilla', 'ventanilla')
      .leftJoinAndSelect(
        'usuario.usuarioComision',
        'usuarioComision',
        'usuarioComision.estado NOT IN (:...estadoUCo)',
        {
          estadoUCo: [
            ComisionUsuarioEstado.ELIMINADO,
            ComisionUsuarioEstado.FINALIZADO,
          ],
        }
      )
      .leftJoinAndSelect('usuarioComision.organismo', 'organismoComision')
      .leftJoinAndSelect(
        'organismoComision.organismoRegional',
        'organismoRegionalComision'
      )
      .leftJoinAndSelect(
        'organismoRegionalComision.regional',
        'regionalComision'
      )
      .leftJoinAndSelect('usuarioCargo.docInterino', 'docInterino')
      .leftJoinAndSelect('docInterino.cite', 'cite')
      .select([
        'usuario.id',
        'usuario.usuario',
        'usuario.estado',
        'usuario.justificacionCambioEstado',
        'usuario.correoElectronico',
        'usuario.preferencias',
        'usuarioRol.id',
        'usuarioRol.idRol',
        'usuarioRol.idUsuario',
        'usuarioRol.estado',
        'rol.id',
        'rol.rol',
        'rol.nombre',
        'persona.id',
        'persona.nroDocumento',
        'persona.nombres',
        'persona.primerApellido',
        'persona.segundoApellido',
        'persona.fechaNacimiento',
        'persona.tipoDocumento',
        'persona.telefono',
        'persona.genero',
        'persona.fotoPerfil',
        'ciudadanoEntidadList.id',
        'entidad.id',
        'entidad.nombre',
        'entidad.sigla',
        'usuarioSecretario.id',
        'usuarioSecretario.estado',
        'cargoSecretario.id',
        'cargoSecretario.nombre',
        'usuarioCargo.id',
        'usuarioCargo.fechaInicio',
        'usuarioCargo.fechaFin',
        'usuarioCargo.fechaFinalizacion',
        'usuarioCargo.fechaAsignacion',
        'usuarioCargo.tipoAsignacion',
        'usuarioCargo.estado',
        'docInterino.id',
        'docInterino.resumen',
        'cite.id',
        'cite.cite',
        'paramTipoAsignacion.codigo',
        'paramTipoAsignacion.nombre',
        'paramTipoAsignacion.grupo',
        'cargo.id',
        'cargo.nombre',
        'cargo.numeroAsignacion',
        'cargo.estado',
        'organismo.id',
        'organismo.nombre',
        'organismoRegional.idRegional',
        'regional.id',
        'regional.nombre',
        'regional.color',
        'usuarioGestorList.id',
        'usuarioGestorList.estado',
        'gestorCorrespondencia.id',
        'gestorCorrespondencia.nombre',
        'gestorCorrespondencia.gestorSalida',
        'usuarioVentanillaList.id',
        'usuarioVentanillaList.estado',
        'ventanilla.id',
        'ventanilla.nombre',
        'usuarioComision.id',
        'usuarioComision.idUsuario',
        'usuarioComision.idOrganismo',
        'usuarioComision.fechaInicio',
        'usuarioComision.fechaFin',
        'usuarioComision.estado',
        'organismoComision.id',
        'organismoComision.nombre',
        'organismoRegionalComision.id',
        'regionalComision.id',
        'regionalComision.nombre',
      ])
      .andWhere(`usuario.id = :idUsuario`, {
        idUsuario: idUsuario,
      })
      .orderBy('paramTipoAsignacion.nombre', 'DESC')
      .addOrderBy('organismoComision.nombre')
      .addOrderBy('rol.nombre')

    return await query.getOne()
  }

  async buscarNombreUsuarioPorId(
    idUsuario: string,
    transaction?: EntityManager
  ) {
    return await (transaction || this.dataSource)
      .getRepository(Usuario)
      .createQueryBuilder('usuario')
      .innerJoinAndSelect('usuario.persona', 'persona')
      .select([
        'usuario.id',
        'persona.id',
        'persona.nombres',
        'persona.primerApellido',
        'persona.segundoApellido',
      ])
      .where('usuario.id = :idUsuario', { idUsuario })
      .getOne()
  }

  async activarUsuario(
    idUsuario: string,
    justificacion: string,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    await (transaction || this.dataSource).getRepository(Usuario).update(
      { id: idUsuario },
      {
        estado: UsuarioEstado.ACTIVE,
        justificacionCambioEstado: justificacion,
        usuarioModificacion: usuarioAuditoria,
      }
    )
  }

  async inactivarUsuario(
    idUsuario: string,
    justificacion: string,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    await (transaction || this.dataSource).getRepository(Usuario).update(
      { id: idUsuario },
      {
        estado: UsuarioEstado.INACTIVE,
        justificacionCambioEstado: justificacion,
        usuarioModificacion: usuarioAuditoria,
      }
    )
  }

  async darBajaUsuario(
    idUsuario: string,
    justificacion: string,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    await (transaction || this.dataSource).getRepository(Usuario).update(
      { id: idUsuario },
      {
        estado: UsuarioEstado.BAJA,
        justificacionCambioEstado: justificacion,
        usuarioModificacion: usuarioAuditoria,
      }
    )
  }

  async justificacion(
    idUsuario: string,
    justifiacion: string,
    usuarioEstado: string,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const valorAnterior = await this.ultimoEstado(idUsuario, transaction)

    if (valorAnterior !== null) {
      return await (transaction || this.dataSource)
        .getRepository(UsuarioJustificacion)
        .save(
          new UsuarioJustificacion({
            valorAnterior: valorAnterior,
            valorNuevo: usuarioEstado,
            justificacion: justifiacion,
            idUsuario: idUsuario,
            usuarioCreacion: usuarioAuditoria,
          })
        )
    }
  }

  async ultimoEstado(idUsuario: string, transaction?: EntityManager) {
    const usuarioRepository = (transaction || this.dataSource).getRepository(
      Usuario
    )
    const usuarioAntes = await usuarioRepository.findOne({
      where: { id: idUsuario },
    })
    if (usuarioAntes) {
      const estadoAnterior = usuarioAntes.estado
      return estadoAnterior
    } else {
      return null
    }
  }

  async obtenerTotalUsuariosActivos() {
    return await this.dataSource.getRepository(Usuario).count({
      where: { estado: UsuarioEstado.ACTIVE, id: Not(USUARIO_SISTEMA) },
    })
  }

  async contarUsuariosActivosPorRol(
    idRol: string,
    idUsuarioExcluir: string,
    transaction?: EntityManager
  ) {
    return await (transaction || this.dataSource)
      .getRepository(Usuario)
      .createQueryBuilder('usuario')
      .innerJoinAndSelect(
        'usuario.usuarioRol',
        'usuarioRol',
        '(usuarioRol.estado = :estadoUR AND usuarioRol.idRol = :idRol)',
        { estadoUR: UsuarioRolEstado.ACTIVE, idRol }
      )
      .where(
        '(usuario.id != :idUsuarioExcluir AND usuario.estado = :estadoU)',
        { estadoU: UsuarioEstado.ACTIVE, idUsuarioExcluir }
      )
      .getCount()
  }
}
