import { Injectable } from '@nestjs/common'
import { DataSource, EntityManager } from 'typeorm'
import { Derivacion } from '../entity'
import { BaseRepository } from '../../../../common/base'
import {
  EstadoHojaRuta,
  EstadoHojaRutaDocumento,
  OrigenHojaRuta,
} from '../../hojas-ruta/constant'
import { Cargo } from '../../../admin/cargos/entity'
import { Ventanilla } from '../../../admin/ventanillas/entity'
import { Usuario } from '../../../../core/usuario/entity/usuario.entity'
import { GestorCorrespondencia } from '../../../admin/gestores-correspondencia/entity'
import { ParamTipoParticipanteHR } from '../../../../common/constants/parametro.enum'
import { Entidad } from '../../../admin/entidades/entity'
import { EstadoDerivacion } from '../constant'
import { EstadoDocumento } from '../../documentos/constant'

@Injectable()
export class DerivacionRepository extends BaseRepository<Derivacion> {
  constructor(protected dataSource: DataSource) {
    super(dataSource, Derivacion)

    dataSource.getMetadata(Derivacion).columns.map((column) => {
      if (column.databaseName === 'rutaPadreId') {
        column.isVirtual = false
      }
      if (column.databaseName === 'mpath') {
        column.isVirtual = false
      }
      return column
    })
  }

  async crear(
    datos: Partial<Derivacion>,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosGuardar = new Derivacion({
      ...datos,
      usuarioCreacion: usuarioAuditoria,
    })
    return await this.dbTreeCrearRegistro(datosGuardar, transaction)
  }

  async actualizar(
    idDerivacion: string,
    datos: Partial<Derivacion>,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosGuardar = new Derivacion({
      ...datos,
      usuarioModificacion: usuarioAuditoria,
    })
    return await this.dbTreeActualizarRegistro(
      { id: idDerivacion },
      datosGuardar,
      transaction
    )
  }

  async obtenerDerivacionHojaRuta(
    idHojaRuta: string,
    orden: 'ASC' | 'DESC',
    transaction?: EntityManager
  ) {
    const repo = this.dbObtenerRepo(transaction)
    const query = repo
      .createQueryBuilder('derivacion')
      .innerJoinAndSelect(
        'derivacion.hojaRuta',
        'hojaRuta',
        'hojaRuta.estado != :estadoHrEliminado',
        {
          estadoHrEliminado: EstadoHojaRuta.ELIMINADO,
        }
      )
      .leftJoinAndSelect(
        'derivacion.hojaRutaDocList',
        'hojaRutaDocList',
        'hojaRutaDocList.estado IN (:...estados)',
        {
          estados: [EstadoHojaRutaDocumento.ACTIVO],
        }
      )
      .leftJoinAndSelect(
        'hojaRutaDocList.documento',
        'documento',
        'documento.estado != :estadoDocEliminado',
        {
          estadoDocEliminado: EstadoDocumento.ELIMINADO,
        }
      )
      .where('derivacion.idHojaRuta = :idHojaRuta', {
        idHojaRuta: idHojaRuta,
      })
      .orderBy('derivacion.id', orden)

    return await query.getOne()
  }

  async obtenerPenultimaDerivacion(
    idHojaRuta: string,
    transaction?: EntityManager
  ) {
    const repo = this.dbObtenerRepo(transaction)
    const query = repo
      .createQueryBuilder('derivacion')
      .innerJoinAndSelect(
        'derivacion.hojaRuta',
        'hojaRuta',
        'hojaRuta.id = :idHojaRuta AND hojaRuta.estado != :estadoHrEliminado',
        { idHojaRuta, estadoHrEliminado: EstadoHojaRuta.ELIMINADO }
      )
      .leftJoinAndSelect('derivacion.usuarioAtencion', 'usuarioAtencion')
      .leftJoinAndSelect('usuarioAtencion.persona', 'persona')
      .leftJoinAndMapOne(
        'derivacion.tipoVentanilla',
        Ventanilla,
        'ventanilla',
        'ventanilla.id = derivacion.idTipoParticipante AND derivacion.tipoParticipante = :tipoVentanilla',
        { tipoVentanilla: ParamTipoParticipanteHR.VENTANILLA }
      )
      .leftJoinAndMapOne(
        'derivacion.tipoUsuario',
        Usuario,
        'tipoUsuario',
        'tipoUsuario.id = derivacion.idTipoParticipante AND derivacion.tipoParticipante = :tipoUsuario',
        { tipoUsuario: ParamTipoParticipanteHR.USUARIO }
      )
      .leftJoinAndSelect('tipoUsuario.persona', 'personaTipoUsuario')
      .leftJoinAndMapOne(
        'derivacion.tipoEntidad',
        Entidad,
        'participanteTipoEntidad',
        'participanteTipoEntidad.id = derivacion.idTipoParticipante AND derivacion.tipoParticipante = :tipoEntidad',
        { tipoEntidad: ParamTipoParticipanteHR.ENTIDAD }
      )
      .leftJoinAndMapOne(
        'derivacion.tipoCargo',
        Cargo,
        'tipoCargo',
        'tipoCargo.id = derivacion.idTipoParticipante AND derivacion.tipoParticipante = :tipoCargo',
        { tipoCargo: ParamTipoParticipanteHR.CARGO }
      )
      .leftJoinAndMapOne(
        'derivacion.tipoGestorCorrespondencia',
        GestorCorrespondencia,
        'tipoGestorCorrespondencia',
        'tipoGestorCorrespondencia.id = derivacion.idTipoParticipante AND derivacion.tipoParticipante = :tipoGestorCorrespondencia',
        {
          tipoGestorCorrespondencia:
            ParamTipoParticipanteHR.GESTOR_CORRESPONDENCIA,
        }
      )
      .select([
        'derivacion.estado',
        'derivacion.idUsuarioAtencion',
        'derivacion.fechaAtencion',
        'derivacion.fechaCreacion',
        'derivacion.tiempoEstimadoAtencion',
        'derivacion.id',
        'derivacion.tipoParticipante',
        'derivacion.idDocumentoPrincipal',
        'hojaRuta.id',
        'hojaRuta.estado',
        'derivacion.usuarioAtencion',
        'usuarioAtencion.id',
        'persona.id',
        'persona.nombres',
        'persona.primerApellido',
        'persona.segundoApellido',
        'personaTipoUsuario.id',
        'personaTipoUsuario.nombres',
        'personaTipoUsuario.primerApellido',
        'personaTipoUsuario.segundoApellido',
        'ventanilla.id',
        'ventanilla.nombre',
        'tipoUsuario.id',
        'tipoUsuario.usuario',
        'tipoCargo.id',
        'tipoCargo.nombre',
        'participanteTipoEntidad.id',
        'participanteTipoEntidad.nombre',
        'tipoGestorCorrespondencia.id',
        'tipoGestorCorrespondencia.nombre',
      ])
      .where('derivacion.idHojaRuta = :idHojaRuta', {
        idHojaRuta: idHojaRuta,
      })
      .orderBy('derivacion.id', 'DESC')
      .skip(1)
      .take(1)

    return await query.getOne()
  }

  async listarDerivacionesPorHojaRuta(
    derivacionInicial: Derivacion,
    filtros: {
      tiposParticipantes?: ParamTipoParticipanteHR[]
    },
    transaction?: EntityManager
  ) {
    const { tiposParticipantes } = filtros

    const repo = this.dbTreeObtenerRepo(transaction)

    const query = repo
      .createDescendantsQueryBuilder(
        'derivacion',
        'derivacion',
        derivacionInicial
      )
      .innerJoinAndSelect(
        'derivacion.hojaRuta',
        'hojaRuta',
        'hojaRuta.estado != :estadoHrEliminado AND derivacion.idHojaRuta = hojaRuta.id',
        {
          estadoHrEliminado: EstadoHojaRuta.ELIMINADO,
        }
      )
      .leftJoinAndSelect(
        'hojaRuta.hojaRutaPadre',
        'hojaRutaPadrePrincipal',
        'hojaRutaPadrePrincipal.id = hojaRuta.idHojaRutaPadre'
      )
      .leftJoinAndSelect(
        'hojaRutaPadrePrincipal.cite',
        'citeHojaRutaPadrePrincipal',
        ' citeHojaRutaPadrePrincipal.id = hojaRutaPadrePrincipal.idCite'
      )
      .leftJoinAndSelect('hojaRuta.cite', 'cite', 'cite.id = hojaRuta.idCite')
      .leftJoinAndSelect('derivacion.rutaPadre', 'rutaPadre')
      .leftJoinAndSelect(
        'rutaPadre.hojaRuta',
        'hojaRutaPadre',
        'hojaRutaPadre.estado != :estadoHrPadreEliminado',
        {
          estadoHrPadreEliminado: EstadoHojaRuta.ELIMINADO,
        }
      )
      .leftJoinAndSelect(
        'hojaRutaPadre.cite',
        'citeHojaRutaPadre',
        'citeHojaRutaPadre.id = hojaRutaPadre.idCite'
      )
      .leftJoinAndSelect(
        'hojaRuta.hojaRutaDocList',
        'hojaRutaDocList',
        'hojaRutaDocList.estado = :estadoHojaRutaDoc AND hojaRutaDocList.idHojaRuta = hojaRuta.id',
        {
          estadoHojaRutaDoc: EstadoHojaRutaDocumento.ACTIVO,
        }
      )
      .leftJoinAndSelect(
        'hojaRutaDocList.documento',
        'documento',
        'documento.estado != :estadoDocEliminado AND hojaRutaDocList.idDocumento = documento.id',
        {
          estadoDocEliminado: EstadoDocumento.ELIMINADO,
        }
      )
      .leftJoinAndSelect(
        'documento.cite',
        'citeDocumento',
        'citeDocumento.id = documento.idCite'
      )
      .leftJoinAndSelect(
        'derivacion.usuarioAtencion',
        'usuarioAtencion',
        'usuarioAtencion.id = derivacion.idUsuarioAtencion'
      )
      .leftJoinAndSelect(
        'usuarioAtencion.persona',
        'personaAtencion',
        'personaAtencion.id = usuarioAtencion.idPersona'
      )
      .leftJoinAndSelect(
        'derivacion.agrupacionHRList',
        'agrupacionHRList',
        'agrupacionHRList.idDerivacion = derivacion.id'
      )
      .leftJoinAndSelect(
        'agrupacionHRList.hojaRutaFinalizada',
        'hojaRutaAgrupada'
      )
      .leftJoinAndSelect('hojaRutaAgrupada.cite', 'citeHojaRutaAgrupada')
      .leftJoinAndMapOne(
        'derivacion.participanteTipoCargo',
        Cargo,
        'participanteCargo',
        'participanteCargo.id = derivacion.idTipoParticipante AND derivacion.tipoParticipante = :paramCargo',
        {
          paramCargo: ParamTipoParticipanteHR.CARGO,
        }
      )
      .leftJoinAndSelect('participanteCargo.organismo', 'organismo')
      .leftJoinAndMapOne(
        'derivacion.participanteTipoVentanilla',
        Ventanilla,
        'ventanilla',
        'ventanilla.id = derivacion.idTipoParticipante AND derivacion.tipoParticipante = :paramVentanilla',
        {
          paramVentanilla: ParamTipoParticipanteHR.VENTANILLA,
        }
      )
      .leftJoinAndMapOne(
        'derivacion.participanteTipoUsuario',
        Usuario,
        'usuario',
        'usuario.id = derivacion.idTipoParticipante AND derivacion.tipoParticipante = :paramUsuario',
        {
          paramUsuario: ParamTipoParticipanteHR.USUARIO,
        }
      )
      .leftJoinAndMapOne(
        'derivacion.participanteTipoGestorCorrespondencia',
        GestorCorrespondencia,
        'gestorCorrespondencia',
        'gestorCorrespondencia.id = derivacion.idTipoParticipante AND derivacion.tipoParticipante = :paramGestor',
        {
          paramGestor: ParamTipoParticipanteHR.GESTOR_CORRESPONDENCIA,
        }
      )
      .leftJoinAndMapOne(
        'derivacion.participanteTipoEntidad',
        Entidad,
        'participanteEntidad',
        'participanteEntidad.id = derivacion.idTipoParticipante AND derivacion.tipoParticipante = :paramEntidad',
        {
          paramEntidad: ParamTipoParticipanteHR.ENTIDAD,
        }
      )
      .select([
        'derivacion',
        'hojaRuta.id',
        'hojaRuta.estado',
        'hojaRuta.idCite',
        'hojaRuta.fechaCierre',
        'hojaRuta.motivoCierre',
        'hojaRuta.solicitante',
        'hojaRutaPadrePrincipal.id',
        'citeHojaRutaPadrePrincipal.id',
        'citeHojaRutaPadrePrincipal.cite',
        'participanteCargo.id',
        'participanteCargo.nombre',
        'usuarioAtencion.id',
        'personaAtencion.id',
        'personaAtencion.nombres',
        'personaAtencion.genero',
        'personaAtencion.fotoPerfil',
        'personaAtencion.primerApellido',
        'personaAtencion.segundoApellido',
        'participanteCargo.idOrganismo',
        'ventanilla.id',
        'ventanilla.nombre',
        'ventanilla.idOrganismo',
        'usuario.id',
        'usuario.usuario',
        'organismo.id',
        'organismo.nombre',
        'organismo.sigla',
        'gestorCorrespondencia.id',
        'gestorCorrespondencia.nombre',
        'participanteEntidad.id',
        'participanteEntidad.nombre',
        'cite.id',
        'cite.cite',
        'cite.copia',
        'hojaRutaDocList.id',
        'hojaRutaDocList.idDocumento',
        'hojaRutaDocList.idDerivacion',
        'hojaRutaDocList.idHojaRuta',
        'documento.id',
        'documento.estado',
        'citeDocumento.id',
        'citeDocumento.cite',
        'rutaPadre.id',
        'hojaRutaPadre.id',
        'citeHojaRutaPadre.id',
        'citeHojaRutaPadre.cite',
        'citeHojaRutaPadre.copia',
        'agrupacionHRList.id',
        'agrupacionHRList.idDerivacion',
        'agrupacionHRList.idHojaRutaFinalizada',
        'agrupacionHRList.fechaCreacion',
        'hojaRutaAgrupada.id',
        'citeHojaRutaAgrupada.id',
        'citeHojaRutaAgrupada.cite',
        'citeHojaRutaAgrupada.copia',
      ])
      .orderBy('derivacion.id', 'ASC')

    if (tiposParticipantes) {
      query.andWhere('derivacion.tipoParticipante IN (:...tipoParticipante)', {
        tipoParticipante: tiposParticipantes,
      })
    }

    return await query.getMany()
  }

  async listarDerivacionesAnteriores(
    derivacionInicial: Derivacion,
    transaction?: EntityManager
  ) {
    const repo = this.dbTreeObtenerRepo(transaction)

    const query = repo
      .createAncestorsQueryBuilder(
        'derivacion',
        'derivacion',
        derivacionInicial
      )
      .innerJoinAndSelect(
        'derivacion.hojaRuta',
        'hojaRuta',
        'hojaRuta.estado != :estadoHrEliminado',
        {
          estadoHrEliminado: EstadoHojaRuta.ELIMINADO,
        }
      )
      .leftJoinAndSelect('hojaRuta.cite', 'cite')
      .leftJoinAndSelect(
        'hojaRuta.hojaRutaDocList',
        'hojaRutaDocList',
        'hojaRutaDocList.estado IN (:...estados)',
        {
          estados: [EstadoHojaRutaDocumento.ACTIVO],
        }
      )
      .leftJoinAndSelect(
        'hojaRutaDocList.documento',
        'documento',
        'documento.estado != :estadoDocEliminado',
        {
          estadoDocEliminado: EstadoDocumento.ELIMINADO,
        }
      )
      .select([
        'derivacion',
        'hojaRuta.id',
        'hojaRuta.estado',
        'hojaRuta.idCite',
        'cite.id',
        'cite.cite',
        'hojaRutaDocList.id',
        'hojaRutaDocList.estado',
        'hojaRutaDocList.idHojaRuta',
        'hojaRutaDocList.idDocumento',
        'hojaRutaDocList.idDerivacion',
        'documento.id',
        'documento.idUsuarioPropietario',
        'documento.fechaCreacion',
      ])

    return await query.getMany()
  }

  /**
   * Se obtiene la última derivaciones que realizo un usuario con una hoja de ruta
   * @param idHojaRuta Identificador de la hoja de ruta
   * @param idParticipante Id del tipo participante que realizo la derivación
   * @param tipoParticipante Tipo de participante
   * @param estado Estado de la derivación
   * @param transaction
   */
  async derivacionUsuarioHojaRuta(
    idHojaRuta: string,
    idParticipante: string,
    tipoParticipante: ParamTipoParticipanteHR,
    estado?: EstadoDerivacion,
    transaction?: EntityManager
  ) {
    const repo = this.dbObtenerRepo(transaction)

    const query = repo
      .createQueryBuilder('derivacion')
      .select([
        'derivacion.id',
        'derivacion.idHojaRuta',
        'derivacion.idTipoParticipante',
        'derivacion.tipoParticipante',
        'derivacion.estado',
        'derivacion.idUsuarioAtencion',
        'derivacion.fechaAtencion',
        'derivacion.fechaCreacion',
        'derivacion.tiempoEstimadoAtencion',
      ])
      .where('derivacion.idHojaRuta = :idHojaRuta', {
        idHojaRuta,
      })
      .andWhere('derivacion.idTipoParticipante = :idTipoParticipante', {
        idTipoParticipante: idParticipante,
      })
      .andWhere('derivacion.tipoParticipante = :tipoParticipante', {
        tipoParticipante,
      })
      .orderBy('derivacion.id', 'DESC')

    if (estado) {
      query.andWhere('derivacion.estado = :estado', {
        estado,
      })
    }

    return await query.getOne()
  }

  async obtenerTotalDerivacionesPorUsuario(
    idUsuario: string,
    idTipoParticipante: string
  ) {
    const repo = this.dbObtenerRepo()
    return await repo.count({
      where: {
        idUsuarioAtencion: idUsuario,
        idTipoParticipante,
        estado: EstadoDerivacion.COMPLETADO,
      },
    })
  }

  async obtenerTotalHojasRutaDerivadasAParticipante(
    idTipoParticipante: string,
    tipoParticipante: ParamTipoParticipanteHR,
    origenHR: OrigenHojaRuta[]
  ) {
    const repo = this.dbObtenerRepo()
    const query = repo
      .createQueryBuilder('derivacion')
      .leftJoin(
        'derivacion.hojaRuta',
        'hojaRuta',
        'hojaRuta.estado != :estadoHrEliminado',
        {
          estadoHrEliminado: EstadoHojaRuta.ELIMINADO,
        }
      )
      .addSelect(['hojaRuta.origen'])
      .where(
        'derivacion.idTipoParticipante = :idTipoParticipante AND hojaRuta.origen IN (:...origenHR)',
        {
          idTipoParticipante,
          origenHR,
        }
      )
      .andWhere('derivacion.tipoParticipante = :tipoParticipante', {
        tipoParticipante,
      })
      .groupBy('derivacion.idHojaRuta')

    return await query.getCount()
  }

  async listarDerivacionesPorIdHojaRuta(
    idHojaRuta: string,
    filtros: {
      tiposParticipantes?: ParamTipoParticipanteHR[]
    },
    transaction?: EntityManager
  ) {
    const repo = transaction
      ? transaction.getRepository(Derivacion)
      : this.dataSource.getRepository(Derivacion)
    const query = repo
      .createQueryBuilder('derivacion')
      .leftJoinAndMapOne(
        'derivacion.tipoVentanilla',
        Ventanilla,
        'ventanilla',
        'ventanilla.id = derivacion.idTipoParticipante AND derivacion.tipoParticipante = :tipoVentanilla',
        { tipoVentanilla: ParamTipoParticipanteHR.VENTANILLA }
      )
      .leftJoinAndMapOne(
        'derivacion.tipoUsuario',
        Usuario,
        'tipoUsuario',
        'tipoUsuario.id = derivacion.idTipoParticipante AND derivacion.tipoParticipante = :tipoUsuario',
        { tipoUsuario: ParamTipoParticipanteHR.USUARIO }
      )
      .leftJoinAndSelect('tipoUsuario.persona', 'personaTipoUsuario')
      .leftJoinAndMapOne(
        'derivacion.tipoEntidad',
        Entidad,
        'participanteTipoEntidad',
        'participanteTipoEntidad.id = derivacion.idTipoParticipante AND derivacion.tipoParticipante = :tipoEntidad',
        { tipoEntidad: ParamTipoParticipanteHR.ENTIDAD }
      )
      .leftJoinAndMapOne(
        'derivacion.tipoCargo',
        Cargo,
        'tipoCargo',
        'tipoCargo.id = derivacion.idTipoParticipante AND derivacion.tipoParticipante = :tipoCargo',
        { tipoCargo: ParamTipoParticipanteHR.CARGO }
      )
      .leftJoin('tipoCargo.organismo', 'organismo')
      .leftJoinAndMapOne(
        'derivacion.tipoGestorCorrespondencia',
        GestorCorrespondencia,
        'tipoGestorCorrespondencia',
        'tipoGestorCorrespondencia.id = derivacion.idTipoParticipante AND derivacion.tipoParticipante = :tipoGestorCorrespondencia',
        {
          tipoGestorCorrespondencia:
            ParamTipoParticipanteHR.GESTOR_CORRESPONDENCIA,
        }
      )
      .select([
        'derivacion.id',
        'derivacion.estado',
        'derivacion.tipoParticipante',
        'derivacion.idTipoParticipante',
        'derivacion.fechaAtencion',
        'derivacion.fechaCreacion',
        'derivacion.fechaModificacion',
        'ventanilla.id',
        'ventanilla.nombre',
        'tipoUsuario.id',
        'tipoUsuario.usuario',
        'tipoCargo.id',
        'tipoCargo.nombre',
        'organismo',
        'participanteTipoEntidad.id',
        'participanteTipoEntidad.nombre',
        'tipoGestorCorrespondencia.id',
        'tipoGestorCorrespondencia.nombre',
      ])
      .where('derivacion.idHojaRuta = :idHojaRuta', { idHojaRuta })
      .orderBy('derivacion.id', 'DESC')

    return await query.getMany()
  }

  async obtenerDerivacionParaDocumentoPrincipal(
    idDocumento: string,
    idTipoParticipante: string | undefined,
    tipoParticipante: ParamTipoParticipanteHR,
    cargos: string[],
    usuarioAtencion: string,
    transaction?: EntityManager
  ) {
    const query = this.dbObtenerRepo(transaction)
      .createQueryBuilder('derivacion')
      .select(['derivacion.id', 'derivacion.idDocumentoPrincipal'])
      .where('derivacion.idDocumentoPrincipal IS NOT NULL')
      .andWhere('derivacion.tipoParticipante = :tipoParticipante', {
        tipoParticipante,
      })
      .andWhere('derivacion.idDocumentoPrincipal = :idDocumento', {
        idDocumento,
      })

    if (cargos.length > 0) {
      query.andWhere(
        'derivacion.idTipoParticipante IN (:...cargos) AND derivacion.usuarioAtencion = :usuarioAtencion',
        {
          cargos,
          usuarioAtencion: usuarioAtencion,
        }
      )
    } else {
      query.andWhere('derivacion.idTipoParticipante = :idTipoParticipante', {
        idTipoParticipante,
      })
    }
    query.orderBy('derivacion.id', 'DESC')

    return await query.getOne()
  }
}
