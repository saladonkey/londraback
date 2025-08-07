import { Injectable } from '@nestjs/common'
import { BaseRepository } from '../../../../common/base'
import { Brackets, DataSource, EntityManager } from 'typeorm'
import { Documento, ParticipanteDoc } from '../entity'
import { FiltroListaReferenciasDocumentoDto } from '../../../componentes/referencia/dto'
import {
  FiltroDocumentoRepositorioDto,
  FiltroDocumentosHojaRutaDto,
  FiltroDocumentosPendientesAprobacionDto,
  FiltroPermisosDocumentoDto,
  FiltroTablaDocumentosAccesosDto,
  FiltroTablaDocumentosRepositorioDto,
  OpcionesConsultaTablaAprobarFirmarType,
} from '../../bandeja-documentos/dto'
import dayjs from 'dayjs'
import { ConsultaDocumentoQR } from '../../verificacion-documentos/types/consulta-documento-qr.dto'
import {
  EstadoDocumento,
  EstadoParticipanteDoc,
  TipoArchivo,
} from '../constant'
import {
  Compartido,
  ParamClasificacion,
  ParamSolicitante,
  ParamTipoParticipacionDoc,
  ParamValidezLegal,
} from '../../../../common/constants/parametro.enum'
import { EstadoFirmaAprobDocumento } from '../../aprobaciones-firmas/constant'
import {
  FirmaAprobArchivoAdjunto,
  FirmaAprobDocumento,
} from '../../aprobaciones-firmas/entity'
import {
  EstadoHojaRuta,
  EstadoHojaRutaDocumento,
  EstadoParticipanteHojaRuta,
} from '../../hojas-ruta/constant'
import { EstadoRevision } from '../../revisiones-doc/contant'
import { PermisoDocumentoFiltroType } from '../../../admin/permisos-documentos/dto/filtro-listar-arbol-permisos-documentos.dto'
import { IdRolEnum } from '../../../../core/authorization/rol.enum'
import {
  ID_PLANTILLA_DOCUMENTO_EXTERNO_DIGITAL,
  ID_PLANTILLA_DOCUMENTO_EXTERNO_PRESENCIAL,
} from '../../../../common/constants'

@Injectable()
export class DocumentoRepository extends BaseRepository<Documento> {
  constructor(protected dataSource: DataSource) {
    super(dataSource, Documento)
  }

  async crear(
    datos: Partial<Documento>,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosGuardar = new Documento({
      ...datos,
      usuarioCreacion: usuarioAuditoria,
    })
    return await this.dbCrearRegistro(datosGuardar, transaction)
  }

  async buscarDocumentoPorIdConComponentes(
    idDocumento: string,
    transaction?: EntityManager
  ) {
    const query = this.dbObtenerRepo(transaction)
      .createQueryBuilder('documento')
      .leftJoinAndSelect('documento.datos', 'datos')
      .leftJoinAndSelect('documento.plantillaDoc', 'plantilla')
      .leftJoin('documento.hojaRutaDoc', 'hojaRutaDoc')
      .leftJoinAndSelect(
        'hojaRutaDoc.hojaRuta',
        'hojaRuta',
        'hojaRuta.estado != :estadoHrEliminado',
        {
          estadoHrEliminado: EstadoHojaRuta.ELIMINADO,
        }
      )
      .leftJoinAndSelect(
        'hojaRuta.cite',
        'citeHR',
        'citeHR.id IS NOT NULL AND citeHR.id = hojaRuta.idCite'
      )
      .select([
        'documento.id',
        'documento.estado',
        'documento.resumen',
        'documento.idCite',
        'documento.fechaCreacion',
        'documento.fechaModificacion',
        'documento.idPlantillaDocumento',
        'documento.idUsuarioPropietario',
        'documento.idOrganismo',
        'datos.id',
        'datos.clave',
        'datos.valor',
        'plantilla.id',
        'plantilla.datosPlantilla',
        'plantilla.hashDatosPlantilla',
        'hojaRutaDoc.id',
        'hojaRutaDoc.idDocumento',
        'hojaRutaDoc.idHojaRuta',
        'hojaRutaDoc.estado',
        'hojaRuta.id',
        'hojaRuta.estado',
        'hojaRuta.idCite',
        'hojaRuta.asunto',
        'hojaRuta.estado',
        'hojaRuta.estaCon',
        'hojaRuta.origen',
        'citeHR.id',
        'citeHR.cite',
      ])
      .andWhere(
        'documento.id = :id AND documento.estado != :estadoDocEliminado',
        {
          id: idDocumento,
          estadoDocEliminado: EstadoDocumento.ELIMINADO,
        }
      )

    return await query.getOne()
  }

  async buscarDocumentoPorId(idDocumento: string, transaction?: EntityManager) {
    const query = this.dbObtenerRepo(transaction)
      .createQueryBuilder('documento')
      .leftJoinAndSelect('documento.cite', 'cite', 'documento.idCite = cite.id')
      .leftJoinAndSelect('documento.plantillaDoc', 'plantilla')
      .leftJoinAndSelect('documento.datos', 'datos')
      .leftJoinAndSelect('documento.firmaAprobList', 'firmaAprobList')
      .leftJoinAndSelect(
        'documento.revisionDoc',
        'revisionDoc',
        'revisionDoc.idDocumento = documento.id'
      )
      .leftJoinAndSelect(
        'documento.hojaRutaDoc',
        'hojaRutaDoc',
        'hojaRutaDoc.idDocumento = documento.id'
      )
      .leftJoinAndSelect(
        'documento.archivoGenerado',
        'archivoGenerado',
        'archivoGenerado.idDocumento = documento.id'
      )
      .leftJoinAndSelect(
        'documento.participantes',
        'participantesDoc',
        'participantesDoc.estado = :estadoParticipante',
        {
          estadoParticipante: EstadoParticipanteDoc.ACTIVO,
        }
      )
      .leftJoinAndSelect(
        'documento.archivoAdjuntoList',
        'archivoAdjuntoList',
        'archivoAdjuntoList.idDocumento = documento.id'
      )
      .select([
        'documento.id',
        'documento.estado',
        'documento.resumen',
        'documento.idCite',
        'documento.fechaCreacion',
        'documento.fechaModificacion',
        'documento.idPlantillaDocumento',
        'documento.idUsuarioPropietario',
        'documento.idOrganismo',
        'cite.id',
        'cite.cite',
        'plantilla.id',
        'plantilla.datosPlantilla',
        'plantilla.hashDatosPlantilla',
        'firmaAprobList.id',
        'firmaAprobList.estado',
        'revisionDoc.id',
        'revisionDoc.cicloActual',
        'hojaRutaDoc.id',
        'hojaRutaDoc.idDocumento',
        'hojaRutaDoc.idHojaRuta',
        'archivoGenerado.id',
        'archivoGenerado.nombreFisico',
        'archivoGenerado.idDocumento',
        'archivoGenerado.hashArchivo',
        'datos.id',
        'datos.clave',
        'datos.valor',
        'participantesDoc.id',
        'participantesDoc.idUsuario',
        'participantesDoc.idCargo',
        'participantesDoc.tipoParticipacion',
        'participantesDoc.estado',
        'archivoAdjuntoList.id',
        'archivoAdjuntoList.hashArchivo',
        'archivoAdjuntoList.nombreOriginal',
      ])
      .andWhere(
        'documento.id = :id AND documento.estado != :estadoDocEliminado',
        {
          id: idDocumento,
          estadoDocEliminado: EstadoDocumento.ELIMINADO,
        }
      )

    return await query.getOne()
  }

  async obtenerDocumentoPorIdParaFinalizarProcesoDeRevision(
    idDocumento: string,
    transaction?: EntityManager
  ) {
    const query = this.dbObtenerRepo(transaction)
      .createQueryBuilder('documento')
      .leftJoinAndSelect(
        'documento.revisionDoc',
        'revisionDoc',
        'revisionDoc.idDocumento = documento.id'
      )
      .leftJoinAndSelect(
        'documento.participantes',
        'participantes',
        'participantes.estado = :estadoParticipante',
        {
          estadoParticipante: EstadoParticipanteDoc.ACTIVO,
        }
      )
      .leftJoin('documento.hojaRutaDoc', 'hojaRutaDoc')
      .leftJoinAndSelect(
        'hojaRutaDoc.hojaRuta',
        'hojaRuta',
        'hojaRuta.estado != :estadoHrEliminado',
        {
          estadoHrEliminado: EstadoHojaRuta.ELIMINADO,
        }
      )
      .leftJoinAndSelect(
        'hojaRuta.participantes',
        'participantesHR',
        'participantesHR.estado = :estadoParticipanteHR',
        {
          estadoParticipanteHR: EstadoParticipanteHojaRuta.ACTIVO,
        }
      )
      .select([
        'documento.id',
        'documento.estado',
        'documento.resumen',
        'documento.idCite',
        'documento.idUsuarioPropietario',
        'documento.idOrganismo',
        'revisionDoc.id',
        'revisionDoc.cicloActual',
        'participantes.id',
        'participantes.tipoParticipacion',
        'participantes.idUsuario',
        'participantes.idCargo',
        'participantes.estado',
        'hojaRutaDoc.id',
        'hojaRutaDoc.idDocumento',
        'hojaRutaDoc.idHojaRuta',
        'hojaRutaDoc.estado',
        'hojaRuta.id',
        'hojaRuta.idCite',
        'hojaRuta.asunto',
        'hojaRuta.estado',
        'hojaRuta.estaCon',
        'hojaRuta.origen',
        'participantesHR.id',
        'participantesHR.tipoParticipante',
        'participantesHR.estaConmigo',
        'participantesHR.participeEnHojaRuta',
        'participantesHR.documentosEnLosQueParticipe',
        'participantesHR.idTipoParticipante',
        'participantesHR.idUsuario',
        'participantesHR.tareasHojaRuta',
      ])
      .where('documento.id = :id AND documento.estado != :estadoDocEliminado', {
        id: idDocumento,
        estadoDocEliminado: EstadoDocumento.ELIMINADO,
      })

    return await query.getOne()
  }

  async obtenerDocumentoParaGenerarPDF(
    idDocumento: string,
    transaction?: EntityManager
  ) {
    const query = this.dbObtenerRepo(transaction)
      .createQueryBuilder('documento')
      .leftJoinAndSelect('documento.cite', 'cite', 'documento.idCite = cite.id')
      .leftJoinAndSelect(
        'documento.datos',
        'datos',
        'datos.idDocumento = documento.id'
      )
      .leftJoinAndSelect('documento.plantillaDoc', 'plantilla')
      .leftJoinAndSelect(
        'documento.archivoGenerado',
        'archivoGenerado',
        'archivoGenerado.idDocumento = documento.id'
      )
      .leftJoinAndSelect(
        'documento.hojaRutaDoc',
        'hojaRutaDoc',
        'hojaRutaDoc.idDocumento = documento.id'
      )
      .leftJoinAndSelect('hojaRutaDoc.hojaRuta', 'hojaRuta')
      .leftJoinAndSelect('hojaRuta.cite', 'citeHR')
      .leftJoinAndSelect(
        'documento.revisionDoc',
        'revisionDoc',
        'revisionDoc.idDocumento = documento.id'
      )
      .leftJoinAndSelect(
        'revisionDoc.revisiones',
        'revisiones',
        'revisionDoc.id = revisiones.idRevisionDoc AND revisionDoc.cicloActual = revisiones.nroCiclo'
      )
      .leftJoinAndSelect(
        'revisiones.participanteDoc',
        'participanteDoc',
        'participanteDoc.estado = :estadoParticipante AND participanteDoc.idDocumento = documento.id',
        {
          estadoParticipante: EstadoParticipanteDoc.ACTIVO,
        }
      )
      .leftJoinAndSelect(
        'documento.solicitudSaliente',
        'solicitudSaliente',
        'solicitudSaliente.idDocumento = documento.id'
      )
      .select([
        'documento.id',
        'documento.config',
        'documento.estado',
        'documento.idCite',
        'documento.resumen',
        'documento.idOrganismo',
        'documento.idUsuarioPropietario',
        'documento.fechaCreacion',
        'cite.id',
        'cite.cite',
        'datos.id',
        'datos.clave',
        'datos.valor',
        'plantilla.id',
        'plantilla.datosPlantilla',
        'plantilla.version',
        'plantilla.hashDatosPlantilla',
        'archivoGenerado.id',
        'archivoGenerado.nombreFisico',
        'archivoGenerado.hashArchivo',
        'archivoGenerado.idDocumento',
        'hojaRutaDoc.id',
        'hojaRutaDoc.estado',
        'hojaRutaDoc.idHojaRuta',
        'hojaRutaDoc.idDocumento',
        'hojaRutaDoc.idDerivacion',
        'revisionDoc.id',
        'revisionDoc.cicloActual',
        'revisiones.id',
        'revisiones.estado',
        'revisiones.observacion',
        'participanteDoc.id',
        'participanteDoc.estado',
        'participanteDoc.idUsuario',
        'participanteDoc.idCargo',
        'hojaRuta.id',
        'hojaRuta.estado',
        'hojaRuta.asunto',
        'hojaRuta.estaCon',
        'hojaRuta.datosSolicitante',
        'hojaRuta.idCite',
        'hojaRuta.origen',
        'hojaRuta.solicitante',
        'citeHR.id',
        'citeHR.cite',
        'solicitudSaliente.id',
        'solicitudSaliente.estadoSolicitud',
        'solicitudSaliente.datos',
        'solicitudSaliente.fechaCreacion',
        'solicitudSaliente.respuesta',
      ])
      .where('documento.id = :id AND documento.estado != :estadoDocEliminado', {
        id: idDocumento,
        estadoDocEliminado: EstadoDocumento.ELIMINADO,
      })

    return await query.getOne()
  }

  async obtenerDocumentoParaEliminar(
    idDocumento: string,
    transaction?: EntityManager
  ) {
    const query = this.dbObtenerRepo(transaction)
      .createQueryBuilder('documento')
      .leftJoinAndSelect('documento.participantes', 'participantes')
      .leftJoinAndSelect('documento.hojaRutaDoc', 'hojaRutaDoc')
      .leftJoinAndSelect(
        'hojaRutaDoc.hojaRuta',
        'hojaRuta',
        'hojaRuta.estado != :estadoHrEliminado',
        {
          estadoHrEliminado: EstadoHojaRuta.ELIMINADO,
        }
      )
      .leftJoinAndSelect('hojaRuta.cite', 'citeHR')
      .leftJoinAndSelect(
        'hojaRuta.hojaRutaDocList',
        'hojaRutaDocList',
        'hojaRutaDocList.idHojaRuta = hojaRuta.id'
      )
      .select([
        'documento.id',
        'documento.estado',
        'documento.idCite',
        'documento.resumen',
        'participantes.id',
        'participantes.tipoParticipacion',
        'participantes.id',
        'participantes.idUsuario',
        'participantes.idCargo',
        'participantes.estado',
        'hojaRutaDoc.id',
        'hojaRutaDoc.idDocumento',
        'hojaRutaDoc.idHojaRuta',
        'hojaRutaDoc.estado',
        'hojaRuta.id',
        'hojaRuta.idCite',
        'hojaRuta.estado',
        'citeHR.id',
        'citeHR.cite',
        'citeHR.copia',
        'hojaRutaDocList.id',
      ])
      .where('documento.id = :id AND documento.estado != :estadoDocEliminado', {
        id: idDocumento,
        estadoDocEliminado: EstadoDocumento.ELIMINADO,
      })

    return await query.getOne()
  }

  async obtenerDocumentoParaAsociarHojaRuta(
    idDocumento: string,
    transaction?: EntityManager
  ) {
    const query = this.dbObtenerRepo(transaction)
      .createQueryBuilder('documento')
      .leftJoinAndSelect(
        'documento.revisionDoc',
        'revisionDoc',
        'revisionDoc.idDocumento = documento.id'
      )
      .leftJoinAndSelect(
        'revisionDoc.revisiones',
        'revisiones',
        'revisionDoc.id = revisiones.idRevisionDoc AND revisionDoc.cicloActual = revisiones.nroCiclo'
      )
      .leftJoinAndSelect(
        'documento.hojaRutaDoc',
        'hojaRutaDoc',
        'hojaRutaDoc.idDocumento = documento.id'
      )
      .leftJoinAndSelect(
        'documento.plantillaDoc',
        'plantillaDoc',
        'plantillaDoc.id = documento.idPlantillaDocumento'
      )
      .leftJoinAndSelect(
        'documento.participantes',
        'participantesDocumento',
        'participantesDocumento.estado = :estadoParticipante AND participantesDocumento.idDocumento = documento.id',
        {
          estadoParticipante: EstadoParticipanteDoc.ACTIVO,
        }
      )
      .leftJoinAndSelect('documento.datos', 'datos')
      .select([
        'documento.id',
        'documento.estado',
        'documento.idUsuarioPropietario',
        'documento.resumen',
        'hojaRutaDoc.id',
        'hojaRutaDoc.estado',
        'hojaRutaDoc.idHojaRuta',
        'revisionDoc.id',
        'revisionDoc.cicloActual',
        'revisiones.id',
        'revisiones.estado',
        'plantillaDoc.id',
        'plantillaDoc.datosPlantilla',
        'participantesDocumento.id',
        'participantesDocumento.idUsuario',
        'participantesDocumento.idCargo',
        'participantesDocumento.tipoParticipacion',
        'participantesDocumento.participanteInterino',
        'datos.id',
        'datos.clave',
        'datos.valor',
      ])
      .where('documento.id = :id AND documento.estado != :estadoDocEliminado', {
        id: idDocumento,
        estadoDocEliminado: EstadoDocumento.ELIMINADO,
      })

    return await query.getOne()
  }

  async buscarDocumentoPorCite(citeDoc: string, transaction?: EntityManager) {
    const repo = this.dbObtenerRepo(transaction)

    const query = repo
      .createQueryBuilder('documento')
      .innerJoinAndSelect('documento.cite', 'cite')
      .select([
        'documento.id',
        'documento.resumen',
        'documento.estado',
        'cite.id',
        'cite.cite',
      ])
      .where(
        'cite.cite = :citeDoc AND documento.estado != :estadoDocEliminado',
        { citeDoc, estadoDocEliminado: EstadoDocumento.ELIMINADO }
      )

    return await query.getOne()
  }

  //#region VERIFICACIÓN DOCUMENTOS

  async buscarPorCodigoCiteDocumento(codigo: string, citeDocumento: string) {
    return await this.dataSource
      .getRepository(Documento)
      .createQueryBuilder('documento')
      .leftJoinAndSelect('documento.archivoGenerado', 'archivoGenerado')
      .leftJoinAndSelect('documento.cite', 'cite')
      .select([
        'documento.id',
        'archivoGenerado.nombreFisico',
        'archivoGenerado.id',
      ])
      .where(`documento.codigoVerificacion = :codigo`, { codigo })
      .andWhere(`cite.cite = :citeDocumento`, {
        citeDocumento,
      })
      .andWhere('documento.estado != :estadoDocEliminado', {
        estadoDocEliminado: EstadoDocumento.ELIMINADO,
      })
      .getOne()
  }

  async buscarPorCodigo(codigoDoc: ConsultaDocumentoQR) {
    const { codigo } = codigoDoc
    return await this.dataSource
      .getRepository(Documento)
      .createQueryBuilder('documento')
      .innerJoinAndSelect('documento.archivoGenerado', 'archivoGenerado')
      .select([
        'documento.id',
        'archivoGenerado.id',
        'archivoGenerado.nombreFisico',
      ])
      .where(`documento.codigoVerificacion = :codigo`, { codigo })
      .andWhere('documento.estado != :estadoDocEliminado', {
        estadoDocEliminado: EstadoDocumento.ELIMINADO,
      })
      .getOne()
  }

  //#endregion

  async actualizar(
    id: string,
    datos: Partial<Documento>,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosGuardar = new Documento({
      ...datos,
      usuarioModificacion: usuarioAuditoria,
    })
    return await this.dbActualizarRegistro({ id }, datosGuardar, transaction)
  }

  async eliminarDocumento(
    id: string,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const repo = this.dbObtenerRepo(transaction)

    const datosActualizar = new Documento({
      estado: EstadoDocumento.ELIMINADO,
      usuarioModificacion: usuarioAuditoria,
    })
    return await repo
      .createQueryBuilder()
      .update()
      .set(datosActualizar)
      .where('id = :id', { id })
      .andWhere('idCite IS NULL')
      .execute()
  }

  async listarReferenciasDocumentos(
    filtroBusqueda: FiltroListaReferenciasDocumentoDto,
    transaction?: EntityManager
  ) {
    const { idDocumento, filtro, estados, cites } = filtroBusqueda

    const repo = this.dbObtenerRepo(transaction)

    const query = repo
      .createQueryBuilder('documento')
      .innerJoin('documento.cite', 'citeDoc')
      .select([
        'documento.id',
        'documento.resumen',
        'citeDoc.id',
        'citeDoc.cite',
      ])
      .where('documento.estado != :estadoDocEliminado', {
        estadoDocEliminado: EstadoDocumento.ELIMINADO,
      })

    if (estados) {
      query.where('documento.estado IN (:...estado)', {
        estado: estados,
      })
    }

    if (idDocumento) {
      query.andWhere('documento.id != :idDocumento', {
        idDocumento: idDocumento,
      })
    }

    if (filtro) {
      this.whereUnaccent(query, 'citeDoc.cite', filtro, 'documento')
    }

    if (cites && cites.length > 0) {
      query.andWhere('citeDoc.cite IN (:...cites)', {
        cites: filtroBusqueda.cites,
      })
    }

    return await query.getManyAndCount()
  }

  async listarDocumentosRepositorio(
    paginacionQueryDto: FiltroTablaDocumentosRepositorioDto,
    opcionesConsulta: { ocultarDocumentosEnLosQueParticipe: boolean },
    idsCargos: string[],
    filtrosPermisos: FiltroPermisosDocumentoDto | undefined,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const {
      cite,
      asunto,
      fechaIni,
      fechaFin,
      estado,
      regional,
      idUsuario,
      clasificacionLista,
      tipoDocumentoLista,
      hojarutaCite,
      hojarutaAsunto,
      fechaIniHojaRuta,
      fechaFinHojaRuta,
      limite,
      saltar,
      orden,
      sentido,
    } = paginacionQueryDto

    const query = this.dbObtenerRepo(transaction)
      .createQueryBuilder('documento')
      .leftJoinAndSelect('documento.archivoGenerado', 'archivoGenerado')
      .leftJoinAndSelect('documento.revisionDoc', 'revisionDoc')
      .leftJoinAndSelect('documento.cite', 'cite')
      .leftJoinAndSelect('documento.datos', 'datos')
      .leftJoinAndSelect('documento.plantillaDoc', 'plantillaDoc')
      .innerJoinAndSelect('documento.hojaRutaDoc', 'hojaRutaDoc')
      .innerJoinAndSelect(
        'hojaRutaDoc.hojaRuta',
        'hojaRuta',
        'hojaRuta.idCite IS NOT NULL AND hojaRuta.estado != :estadoHrEliminado',
        {
          estadoHrEliminado: EstadoHojaRuta.ELIMINADO,
        }
      )
      .leftJoinAndSelect('hojaRuta.cite', 'citeHR')
      .leftJoinAndSelect(
        'hojaRuta.hojaRutaPadre',
        'hojaRutaPadre',
        'hojaRutaPadre.id = hojaRuta.idHojaRutaPadre'
      )
      .leftJoinAndSelect(
        'hojaRutaPadre.cite',
        'citeHojaRutaPadre',
        'citeHojaRutaPadre.id IS NOT NULL AND citeHojaRutaPadre.id = hojaRutaPadre.idCite'
      )
      .leftJoinAndSelect(
        'documento.participantes',
        'participantesDocumento',
        'participantesDocumento.estado = :estadoParticipante',
        {
          estadoParticipante: EstadoParticipanteDoc.ACTIVO,
        }
      )
      .select([
        'documento.id',
        'documento.estado',
        'documento.resumen',
        'documento.idCite',
        'documento.idPlantillaDocumento',
        'documento.idUsuarioPropietario',
        'documento.fechaCreacion',
        'documento.fechaModificacion',
        'cite.id',
        'cite.cite',
        'archivoGenerado.id',
        'archivoGenerado.nombreFisico',
        'datos.id',
        'datos.clave',
        'datos.valor',
        'plantillaDoc.id',
        'plantillaDoc.idPlantilla',
        'plantillaDoc.datosPlantilla',
        'hojaRutaDoc.id',
        'hojaRutaDoc.idDocumento',
        'hojaRutaDoc.fechaCreacion',
        'hojaRutaDoc.idHojaRuta',
        'hojaRuta.id',
        'hojaRuta.idCite',
        'hojaRuta.asunto',
        'hojaRuta.estado',
        'hojaRutaPadre.id',
        'citeHojaRutaPadre.id',
        'citeHojaRutaPadre.cite',
        'citeHR.id',
        'citeHR.cite',
        'citeHR.copia',
        'revisionDoc.id',
        'revisionDoc.cicloActual',
        'participantesDocumento.id',
        'participantesDocumento.idUsuario',
        'participantesDocumento.tipoParticipacion',
      ])
      .where(
        'documento.idCite IS NOT NULL AND documento.estado != :estadoDocEliminado',
        {
          estadoDocEliminado: EstadoDocumento.ELIMINADO,
        }
      )
      .take(limite)
      .skip(saltar)

    if (opcionesConsulta.ocultarDocumentosEnLosQueParticipe) {
      query.andWhere(
        new Brackets((qb) => {
          qb.andWhere(
            'documento.id NOT IN (SELECT id_documento FROM documentos.participantes_doc WHERE id_usuario = :usuarioAuditoria AND id_cargo IN (:...idsCargos))',
            {
              usuarioAuditoria,
              idsCargos: idsCargos.length > 0 ? idsCargos : [null],
            }
          )
        })
      )
    }

    if (filtrosPermisos) {
      const { idsOrganismos, idOrganismoUsuario, clasificacionPermitida } =
        filtrosPermisos

      query.andWhere(
        new Brackets((qb) => {
          if (idsOrganismos && idsOrganismos.length > 0) {
            qb.andWhere(
              "(documento.idOrganismo IN(:...idsOrganismos) OR documento.idOrganismo IS NULL) AND documento.resumen->>'clasificacion' IN (:...clasificacionPermitida)",
              {
                idsOrganismos,
                clasificacionPermitida,
              }
            )
          }

          if (
            clasificacionPermitida.includes(ParamClasificacion.RESERVADO) &&
            idOrganismoUsuario
          ) {
            qb.orWhere(
              "(documento.resumen->>'clasificacion' = :clasificacionReservado AND documento.idOrganismo = :idOrganismoUsuarioReservado)",
              {
                clasificacionReservado: ParamClasificacion.RESERVADO,
                idOrganismoUsuarioReservado: idOrganismoUsuario,
              }
            )
          }

          if (
            clasificacionPermitida.includes(ParamClasificacion.CONFIDENCIAL)
          ) {
            qb.orWhere(
              "documento.resumen->>'clasificacion' = :clasificacionConfidencial AND participantesDocumento.idUsuario = :usuarioParticipante",
              {
                clasificacionConfidencial: ParamClasificacion.CONFIDENCIAL,
                usuarioParticipante: usuarioAuditoria,
              }
            )
          }

          if (clasificacionPermitida.includes(ParamClasificacion.SECRETO)) {
            qb.orWhere(
              "documento.resumen->>'clasificacion' = :clasificacionSecreto",
              {
                clasificacionSecreto: ParamClasificacion.SECRETO,
              }
            )
          }

          if (clasificacionPermitida.includes(ParamClasificacion.PUBLICO)) {
            qb.orWhere(
              "documento.resumen->>'clasificacion' = :clasificacionPublico",
              {
                clasificacionPublico: ParamClasificacion.PUBLICO,
              }
            )
          }
        })
      )
    }

    switch (orden) {
      case 'fechaCreacion':
        query.addOrderBy('documento.fechaCreacion', sentido)
        break
      case 'estado':
        query.addOrderBy('documento.estado', sentido)
        break
      default:
        query.addOrderBy('documento.id', 'DESC')
    }

    if (asunto) {
      this.whereUnaccent(
        query,
        "documento.resumen->>'asunto'",
        asunto,
        'asunto'
      )
    }

    if (cite) {
      query.andWhere('cite.cite ILIKE :cite', { cite: `%${cite}%` })
    }

    if (fechaIni) {
      const fechaFormateada = dayjs(fechaIni).format('YYYY-MM-DD')
      let condicionFecha = `DATE(documento.fechaCreacion) >= :fechaIni`
      const parametros: { fechaIni: string; fechaFin?: string } = {
        fechaIni: fechaFormateada,
      }

      if (fechaFin) {
        const fechaFormateadaFin = dayjs(fechaFin).format('YYYY-MM-DD')
        condicionFecha = `DATE(documento.fechaCreacion) BETWEEN :fechaIni AND :fechaFin`
        parametros.fechaFin = fechaFormateadaFin
      }

      query.andWhere(condicionFecha, parametros)
    }

    if (estado) {
      query.andWhere('documento.estado = :estado', {
        estado: estado,
      })
    }

    if (regional) {
      query
        .innerJoin('documento.organismo', 'o')
        .innerJoin('o.organismoRegional', 'or2')
        .andWhere('or2.idRegional = :regional', {
          regional: regional,
        })
    }

    //check list

    if (tipoDocumentoLista) {
      query.andWhere(`plantillaDoc.idPlantilla IN (:...tipoDocumentoLista)`, {
        tipoDocumentoLista: tipoDocumentoLista,
      })
    }

    if (clasificacionLista) {
      query.andWhere(
        `documento.resumen->>'clasificacion' IN (:...clasificacionLista)`,
        {
          clasificacionLista: clasificacionLista,
        }
      )
    }

    if (idUsuario) {
      query.andWhere('documento.idUsuarioPropietario = :idUsuario', {
        idUsuario: idUsuario,
      })
    }

    if (hojarutaCite) {
      query.andWhere('citeHR.cite ILIKE :citeHR', {
        citeHR: `%${hojarutaCite}%`,
      })
    }

    if (hojarutaAsunto) {
      query.andWhere('hojaRuta.asunto ILIKE :asuntoHR', {
        asuntoHR: `%${hojarutaAsunto}%`,
      })
    }

    if (fechaIniHojaRuta) {
      const fechaFormateadaHojaRuta =
        dayjs(fechaIniHojaRuta).format('YYYY-MM-DD')
      let condicionFecha = `DATE(hojaRuta.fechaCreacion) >= :fechaIniHR`
      const parametros: { fechaIniHR: string; fechaFinHR?: string } = {
        fechaIniHR: fechaFormateadaHojaRuta,
      }

      if (fechaFinHojaRuta) {
        const fechaFormateadaFinHojaRuta =
          dayjs(fechaFinHojaRuta).format('YYYY-MM-DD')
        condicionFecha = `DATE(hojaRuta.fechaCreacion) BETWEEN :fechaIniHR AND :fechaFinHR`
        parametros.fechaFinHR = fechaFormateadaFinHojaRuta
      }
      query.andWhere(condicionFecha, parametros)
    }

    return await query.getManyAndCount()
  }

  async listarDocumentosPendientesFirmaAprobacion(
    paginacionQueryDto: FiltroDocumentosPendientesAprobacionDto,
    opcionesConsulta: OpcionesConsultaTablaAprobarFirmarType,
    rolAuditoria: string,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const {
      cite,
      idDocumento,
      asunto,
      fechaIni,
      fechaFin,
      clasificacionLista,
      tipoDocumentoLista,
      hojarutaCite,
      hojarutaAsunto,
      fechaIniHojaRuta,
      fechaFinHojaRuta,
      limite,
      saltar,
      orden,
      sentido,
      accionRealizada,
      compartido,
    } = paginacionQueryDto
    const {
      validezLegal, //
      tipoParticipantesDoc,
      idsCargos,
      esVentanilla,
    } = opcionesConsulta

    const query = this.dbObtenerRepo(transaction)
      .createQueryBuilder('documento')
      .leftJoinAndSelect('documento.archivoGenerado', 'archivoGenerado')
      .leftJoinAndSelect('documento.revisionDoc', 'revisionDoc')
      .leftJoinAndSelect('documento.cite', 'cite')
      .leftJoinAndSelect('documento.datos', 'datos')
      .leftJoinAndSelect('documento.plantillaDoc', 'plantillaDoc')
      .innerJoinAndSelect('documento.hojaRutaDoc', 'hojaRutaDoc')
      .innerJoinAndSelect(
        'hojaRutaDoc.hojaRuta',
        'hojaRuta',
        'hojaRuta.idCite IS NOT NULL AND hojaRuta.estado NOT IN (:...estadoHrExcluir)',
        {
          estadoHrExcluir: [EstadoHojaRuta.ELIMINADO, EstadoHojaRuta.ANULADO],
        }
      )
      .leftJoinAndSelect('hojaRuta.cite', 'citeHR')
      .leftJoinAndSelect(
        'hojaRuta.hojaRutaPadre',
        'hojaRutaPadre',
        'hojaRutaPadre.id = hojaRuta.idHojaRutaPadre'
      )
      .leftJoinAndSelect(
        'hojaRutaPadre.cite',
        'citeHojaRutaPadre',
        'citeHojaRutaPadre.id IS NOT NULL AND citeHojaRutaPadre.id = hojaRutaPadre.idCite'
      )
      .leftJoinAndSelect(
        'documento.participantes',
        'participantesDocumento',
        'participantesDocumento.estado = :estadoParticipante AND participantesDocumento.idUsuario = :usuarioAuditoria',
        {
          estadoParticipante: EstadoParticipanteDoc.ACTIVO,
          usuarioAuditoria,
        }
      )
      .innerJoinAndSelect(
        'documento.firmaAprobList',
        'firmaAprobList',
        validezLegal === ParamValidezLegal.CIUDADANIA_DIGITAL
          ? 'firmaAprobList.idParticipanteDoc = participantesDocumento.id'
          : 'firmaAprobList.estado = :estadoFirmaAprobList AND firmaAprobList.idParticipanteDoc = participantesDocumento.id',
        {
          estadoFirmaAprobList: EstadoFirmaAprobDocumento.PENDIENTE,
        }
      )
      .select([
        'documento.id',
        'documento.estado',
        'documento.resumen',
        'documento.idCite',
        'documento.idPlantillaDocumento',
        'documento.idUsuarioPropietario',
        'documento.fechaCreacion',
        'documento.fechaModificacion',
        'documento.tamanioArchivoGenerado',
        'documento.tamanioArchivosAdjuntos',
        'documento.cantidadUsuariosCompartidos',
        'cite.id',
        'cite.cite',
        'archivoGenerado.id',
        'archivoGenerado.nombreFisico',
        'datos.id',
        'datos.clave',
        'datos.valor',
        'plantillaDoc.id',
        'plantillaDoc.idPlantilla',
        'plantillaDoc.datosPlantilla',
        'hojaRutaDoc.id',
        'hojaRutaDoc.idDocumento',
        'hojaRutaDoc.fechaCreacion',
        'hojaRutaDoc.idHojaRuta',
        'hojaRuta.id',
        'hojaRuta.idCite',
        'hojaRuta.asunto',
        'hojaRuta.estado',
        'hojaRutaPadre.id',
        'citeHojaRutaPadre.id',
        'citeHojaRutaPadre.cite',
        'citeHR.id',
        'citeHR.cite',
        'citeHR.copia',
        'revisionDoc.id',
        'revisionDoc.cicloActual',
        'participantesDocumento.id',
        'participantesDocumento.idUsuario',
        'participantesDocumento.tipoParticipacion',
      ])
      .where(
        'documento.idCite IS NOT NULL AND documento.estado = :estadoDocumento',
        {
          estadoDocumento: EstadoDocumento.REVISADO,
        }
      )

    // Cuando se aprueba con CD, un documento esta pendiente mientras no se aprueben todos los archivos
    if (validezLegal === ParamValidezLegal.CIUDADANIA_DIGITAL) {
      query.andWhere(
        '(firmaAprobList.estado = :estadoFirmaAprobList  OR ( documento.idUsuarioPropietario = :idUsuarioPropietario AND documento.adjuntosAprobadosFirmados = :adjuntosAprobadosFirmados))',
        {
          estadoFirmaAprobList: EstadoFirmaAprobDocumento.PENDIENTE,
          idUsuarioPropietario: usuarioAuditoria,
          adjuntosAprobadosFirmados: false,
        }
      )
    }

    // End

    if (rolAuditoria === IdRolEnum.VENTANILLA) {
      query.andWhere('plantillaDoc.idPlantilla IN (:...plantillasValidas)', {
        plantillasValidas: [ID_PLANTILLA_DOCUMENTO_EXTERNO_PRESENCIAL],
      })
    }

    if (rolAuditoria === IdRolEnum.FUNCIONARIO) {
      query.andWhere(
        'plantillaDoc.idPlantilla NOT IN (:...plantillasExcluir)',
        {
          plantillasExcluir: [
            ID_PLANTILLA_DOCUMENTO_EXTERNO_DIGITAL,
            ID_PLANTILLA_DOCUMENTO_EXTERNO_PRESENCIAL,
          ],
        }
      )
    }

    query.take(limite).skip(saltar)

    switch (orden) {
      case 'fechaCreacion':
        query.addOrderBy('documento.fechaCreacion', sentido)
        break
      case 'estado':
        query.addOrderBy('documento.estado', sentido)
        break
      default:
        query.addOrderBy('documento.id', 'DESC')
    }

    if (tipoParticipantesDoc && tipoParticipantesDoc.length > 0) {
      query.andWhere(
        'participantesDocumento.tipoParticipacion IN (:...tipoParticipacionDoc)',
        {
          tipoParticipacionDoc: tipoParticipantesDoc,
        }
      )
    }

    if (idsCargos && idsCargos.length > 0) {
      query.andWhere(
        'participantesDocumento.idCargo IN (:...idsCargos) AND participantesDocumento.idUsuario = :idUsuarioParticipante AND participantesDocumento.estado = :estadoParticipante',
        {
          estadoParticipante: EstadoParticipanteDoc.ACTIVO,
          idsCargos: idsCargos,
          idUsuarioParticipante: usuarioAuditoria,
        }
      )
    }

    if (asunto) {
      this.whereUnaccent(
        query,
        "documento.resumen->>'asunto'",
        asunto,
        'asunto'
      )
    }

    if (cite) {
      query.andWhere('cite.cite ILIKE :cite', { cite: `%${cite}%` })
    }

    if (idDocumento) {
      query.andWhere('documento.id = :idDocumento', {
        idDocumento: idDocumento,
      })
    }

    if (validezLegal) {
      query.andWhere(
        `plantillaDoc.datosPlantilla ->> 'validezLegal' = :validezLegal`,
        {
          validezLegal: validezLegal,
        }
      )
    }

    if (fechaIni) {
      const fechaFormateada = dayjs(fechaIni).format('YYYY-MM-DD')
      let condicionFecha = `DATE(documento.fechaCreacion) >= :fechaIni`
      const parametros: { fechaIni: string; fechaFin?: string } = {
        fechaIni: fechaFormateada,
      }

      if (fechaFin) {
        const fechaFormateadaFin = dayjs(fechaFin).format('YYYY-MM-DD')
        condicionFecha = `DATE(documento.fechaCreacion) BETWEEN :fechaIni AND :fechaFin`
        parametros.fechaFin = fechaFormateadaFin
      }

      query.andWhere(condicionFecha, parametros)
    }

    //check list
    if (tipoDocumentoLista) {
      query.andWhere(`plantillaDoc.idPlantilla IN (:...tipoDocumentoLista)`, {
        tipoDocumentoLista: tipoDocumentoLista,
      })
    }

    if (clasificacionLista) {
      query.andWhere(
        `documento.resumen->>'clasificacion' IN (:...clasificacionLista)`,
        {
          clasificacionLista: clasificacionLista,
        }
      )
    }

    if (hojarutaCite) {
      query.andWhere('citeHR.cite ILIKE :citeHR', {
        citeHR: `%${hojarutaCite}%`,
      })
    }

    if (hojarutaAsunto) {
      query.andWhere('hojaRuta.asunto ILIKE :asuntoHR', {
        asuntoHR: `%${hojarutaAsunto}%`,
      })
    }

    if (fechaIniHojaRuta) {
      const fechaFormateadaHojaRuta =
        dayjs(fechaIniHojaRuta).format('YYYY-MM-DD')
      let condicionFecha = `DATE(hojaRutaDoc.fechaCreacion) >= :fechaInicioHR`
      const parametros: { fechaInicioHR: string; fechaFinHR?: string } = {
        fechaInicioHR: fechaFormateadaHojaRuta,
      }

      if (fechaFinHojaRuta) {
        const fechaFormateadaFinHojaRuta =
          dayjs(fechaFinHojaRuta).format('YYYY-MM-DD')
        condicionFecha = `DATE(hojaRutaDoc.fechaCreacion) BETWEEN :fechaInicioHR AND :fechaFinHR`
        parametros.fechaFinHR = fechaFormateadaFinHojaRuta
      }
      query.andWhere(condicionFecha, parametros)
    }

    if (esVentanilla) {
      query.andWhere(
        "documento.resumen ->> 'solicitante' IN (:...solicitanteVentanilla)",
        {
          solicitanteVentanilla: [
            ParamSolicitante.ENTIDAD_PUBLICA,
            ParamSolicitante.ENTIDAD_PRIVADA,
            ParamSolicitante.PERSONA_NATURAL,
          ],
        }
      )
    }

    if (compartido) {
      query.andWhere(
        `documento.cantidadUsuariosCompartidos ${compartido === Compartido.SI ? '>' : '='} 0`
      )
    }

    if (accionRealizada && accionRealizada.length > 0) {
      // si hay el valor PROPIETARIO en la lista de acciones realizadas Y EL VALOR DE eliminamos el propietario
      const accionRealizadaList =
        accionRealizada.includes(ParamTipoParticipacionDoc.PROPIETARIO) &&
        accionRealizada.includes(ParamTipoParticipacionDoc.DE)
          ? accionRealizada.filter(
              (accion) => accion !== ParamTipoParticipacionDoc.PROPIETARIO
            )
          : accionRealizada

      query.andWhere(
        'participantesDocumento.tipoParticipacion IN (:...accionRealizada)',
        {
          accionRealizada: accionRealizadaList,
        }
      )
    } else {
      // EVITAMOS QUE LA INFORMACIÓN SE DUPLIQUE EN EL PARTICIPANTE PROPIETARIO Y EL PARTICIPANTE DE
      query.andWhere(
        'participantesDocumento.tipoParticipacion IN (:...tipoParticipacion)',
        {
          tipoParticipacion: [
            ParamTipoParticipacionDoc.PARA,
            ParamTipoParticipacionDoc.DE,
            ParamTipoParticipacionDoc.VIA,
          ],
        }
      )
    }

    return await query.getManyAndCount()
  }

  async listarDocumentosPermitidos(
    paginacionQueryDto: FiltroTablaDocumentosAccesosDto,
    filtroPermisosConf: PermisoDocumentoFiltroType,
    transaction?: EntityManager
  ) {
    const {
      cite,
      asunto,
      fechaIni,
      fechaFin,
      creadoPor,
      clasificacionLista,
      tipoDocumentoLista,
      hojarutaCite,
      hojarutaAsunto,
      fechaIniHojaRuta,
      fechaFinHojaRuta,
      limite,
      saltar,
      orden,
      sentido,
    } = paginacionQueryDto

    const query = this.dbObtenerRepo(transaction)
      .createQueryBuilder('documento')
      .leftJoinAndSelect('documento.archivoGenerado', 'archivoGenerado')
      .leftJoinAndSelect('documento.revisionDoc', 'revisionDoc')
      .leftJoinAndSelect('documento.cite', 'cite')
      .leftJoinAndSelect('documento.datos', 'datos')
      .leftJoinAndSelect('documento.plantillaDoc', 'plantillaDoc')
      .innerJoinAndSelect('documento.hojaRutaDoc', 'hojaRutaDoc')
      .innerJoinAndSelect(
        'hojaRutaDoc.hojaRuta',
        'hojaRuta',
        'hojaRuta.idCite IS NOT NULL AND hojaRuta.estado != :estadoHrEliminado',
        {
          estadoHrEliminado: EstadoHojaRuta.ELIMINADO,
        }
      )
      .leftJoinAndSelect('hojaRuta.cite', 'citeHR')
      .leftJoinAndSelect(
        'hojaRuta.hojaRutaPadre',
        'hojaRutaPadre',
        'hojaRutaPadre.id = hojaRuta.idHojaRutaPadre'
      )
      .leftJoinAndSelect(
        'hojaRutaPadre.cite',
        'citeHojaRutaPadre',
        'citeHojaRutaPadre.id IS NOT NULL AND citeHojaRutaPadre.id = hojaRutaPadre.idCite'
      )
      .leftJoinAndSelect(
        'documento.participantes',
        'participantesDocumento',
        'participantesDocumento.estado = :estadoParticipante',
        {
          estadoParticipante: EstadoParticipanteDoc.ACTIVO,
        }
      )
      .leftJoinAndSelect('documento.usuarioPropietario', 'usuarioPropietario')
      .leftJoinAndSelect('usuarioPropietario.persona', 'personaPropietario')
      .select([
        'documento.id',
        'documento.estado',
        'documento.resumen',
        'documento.idCite',
        'documento.idPlantillaDocumento',
        'documento.idUsuarioPropietario',
        'documento.fechaCreacion',
        'documento.fechaModificacion',
        'cite.id',
        'cite.cite',
        'archivoGenerado.id',
        'archivoGenerado.nombreFisico',
        'datos.id',
        'datos.clave',
        'datos.valor',
        'plantillaDoc.id',
        'plantillaDoc.idPlantilla',
        'plantillaDoc.datosPlantilla',
        'hojaRutaDoc.id',
        'hojaRutaDoc.idDocumento',
        'hojaRutaDoc.fechaCreacion',
        'hojaRutaDoc.idHojaRuta',
        'hojaRuta.id',
        'hojaRuta.idCite',
        'hojaRuta.asunto',
        'hojaRuta.estado',
        'hojaRutaPadre.id',
        'citeHojaRutaPadre.id',
        'citeHojaRutaPadre.cite',
        'citeHR.id',
        'citeHR.cite',
        'citeHR.copia',
        'revisionDoc.id',
        'revisionDoc.cicloActual',
        'participantesDocumento.id',
        'participantesDocumento.idUsuario',
        'participantesDocumento.tipoParticipacion',
        'participantesDocumento.idCargo',
        'usuarioPropietario.id',
        'personaPropietario.id',
        'personaPropietario.fotoPerfil',
        'personaPropietario.nombres',
        'personaPropietario.primerApellido',
        'personaPropietario.segundoApellido',
        'personaPropietario.genero',
      ])
      .where(
        'documento.idCite IS NOT NULL AND documento.estado != :estadoDocEliminado',
        {
          estadoDocEliminado: EstadoDocumento.ELIMINADO,
        }
      )
      .take(limite)
      .skip(saltar)
    if (
      filtroPermisosConf?.idDocumentos.length > 0 ||
      filtroPermisosConf?.permisos.length > 0
    ) {
      query.andWhere(
        new Brackets((qb) => {
          if (filtroPermisosConf.idDocumentos.length > 0) {
            qb.orWhere('documento.id IN(:...idDocumentos)', {
              idDocumentos: filtroPermisosConf?.idDocumentos || ['0'],
            })
          }

          filtroPermisosConf.permisos.forEach((permiso, index) => {
            const idsOrganismosParam = `idsOrganismos${index}`
            const idUsuarioParam = `idUsuario${index}`
            const idsPlantillaParam = `idsPlantilla${index}`
            const clasificacionPermitidaParam = `clasificacionPermitida${index}`

            if (permiso.idPlantillas.length > 0) {
              qb.orWhere(
                new Brackets((qbInner) => {
                  qbInner.where(
                    `(documento.idOrganismo IN(:...${idsOrganismosParam}) OR documento.idUsuarioPropietario = :${idUsuarioParam}) AND 
                      plantillaDoc.idPlantilla IN(:...${idsPlantillaParam}) AND 
                      documento.resumen->>'clasificacion' IN (:...${clasificacionPermitidaParam})`,
                    {
                      [idsOrganismosParam]: permiso.idUnidadesDestino || ['0'],
                      [idUsuarioParam]: permiso.idUsuarioDestino || '0',
                      [idsPlantillaParam]: permiso.idPlantillas || ['0'],
                      [clasificacionPermitidaParam]: permiso.tipoDocumentos || [
                        '0',
                      ],
                    }
                  )
                })
              )
            } else {
              qb.orWhere(
                new Brackets((qbInner) => {
                  qbInner.where(
                    `(documento.idOrganismo IN(:...${idsOrganismosParam}) OR documento.idUsuarioPropietario = :${idUsuarioParam}) AND 
                      documento.resumen->>'clasificacion' IN (:...${clasificacionPermitidaParam})`,
                    {
                      [idsOrganismosParam]: permiso.idUnidadesDestino || ['0'],
                      [idUsuarioParam]: permiso.idUsuarioDestino || '0',
                      [clasificacionPermitidaParam]: permiso.tipoDocumentos || [
                        '0',
                      ],
                    }
                  )
                })
              )
            }
          })
        })
      )
    } else {
      return []
    }

    switch (orden) {
      case 'fechaCreacion':
        query.addOrderBy('documento.fechaCreacion', sentido)
        break
      case 'estado':
        query.addOrderBy('documento.estado', sentido)
        break
      default:
        query.addOrderBy('documento.id', 'DESC')
    }

    if (asunto) {
      this.whereUnaccent(
        query,
        "documento.resumen->>'asunto'",
        asunto,
        'asunto'
      )
    }

    if (cite) {
      query.andWhere('cite.cite ILIKE :cite', { cite: `%${cite}%` })
    }

    if (tipoDocumentoLista) {
      query.andWhere(`plantillaDoc.idPlantilla IN (:...tipoDocumentoLista)`, {
        tipoDocumentoLista: tipoDocumentoLista,
      })
    }

    if (fechaIni) {
      const fechaFormateada = dayjs(fechaIni).format('YYYY-MM-DD')
      let condicionFecha = `DATE(documento.fechaCreacion) >= :fechaIni`
      const parametros: { fechaIni: string; fechaFin?: string } = {
        fechaIni: fechaFormateada,
      }

      if (fechaFin) {
        const fechaFormateadaFin = dayjs(fechaFin).format('YYYY-MM-DD')
        condicionFecha = `DATE(documento.fechaCreacion) BETWEEN :fechaIni AND :fechaFin`
        parametros.fechaFin = fechaFormateadaFin
      }

      query.andWhere(condicionFecha, parametros)
    }

    if (clasificacionLista) {
      query.andWhere(
        `documento.resumen->>'clasificacion' IN (:...clasificacionLista)`,
        {
          clasificacionLista: clasificacionLista,
        }
      )
    }

    if (hojarutaCite) {
      query.andWhere('citeHR.cite ILIKE :citeHR', {
        citeHR: `%${hojarutaCite}%`,
      })
    }

    if (hojarutaAsunto) {
      query.andWhere('hojaRuta.asunto ILIKE :asuntoHR', {
        asuntoHR: `%${hojarutaAsunto}%`,
      })
    }

    if (fechaIniHojaRuta) {
      const fechaFormateadaHojaRuta =
        dayjs(fechaIniHojaRuta).format('YYYY-MM-DD')
      let condicionFecha = `DATE(hojaRutaDoc.fechaCreacion) >= :fechaIniHR`
      const parametros: { fechaIniHR: string; fechaFinHR?: string } = {
        fechaIniHR: fechaFormateadaHojaRuta,
      }

      if (fechaFinHojaRuta) {
        const fechaFormateadaFinHojaRuta =
          dayjs(fechaFinHojaRuta).format('YYYY-MM-DD')
        condicionFecha = `DATE(hojaRutaDoc.fechaCreacion) BETWEEN :fechaIniHR AND :fechaFinHR`
        parametros.fechaFinHR = fechaFormateadaFinHojaRuta
      }
      query.andWhere(condicionFecha, parametros)
    }

    //FILTRO CREADO POR
    if (creadoPor) {
      this.whereUnaccentMultiple(query, [
        {
          campo: 'personaPropietario.nombres',
          alias: 'nombre',
          filtro: creadoPor,
        },
        {
          campo: 'personaPropietario.primerApellido',
          alias: 'primerApellido',
          filtro: creadoPor,
        },
        {
          campo: 'personaPropietario.segundoApellido',
          alias: 'segundoApellido',
          filtro: creadoPor,
        },
        {
          campo: `CONCAT(personaPropietario.primerApellido, ' ', personaPropietario.segundoApellido, ' ', personaPropietario.nombres)`,
          alias: 'nombreCompleto',
          filtro: creadoPor,
        },
      ])
    }
    return await query.getManyAndCount()
  }

  //#region - Aprobación de documentos con CD

  // Solicitud de aprobación de archivo generado
  async buscarSolicitudAprobacionArchivoGeneradoPorRequestUuid(
    requestUuid: string,
    transaction?: EntityManager
  ) {
    const repo = transaction
      ? transaction.getRepository(FirmaAprobDocumento)
      : this.dataSource.getRepository(FirmaAprobDocumento)

    const query = repo
      .createQueryBuilder('firmaAprobDocumento')
      .innerJoin('firmaAprobDocumento.documento', 'documento')
      .select([
        'firmaAprobDocumento.id as id',
        'firmaAprobDocumento.estado as estado',
        'firmaAprobDocumento.validezLegal as "validezLegal"',
        'firmaAprobDocumento.idDocumento as "idDocumento"',
        'documento.fechaModificacion as "fechaModificacionDocumento"',
        `'${TipoArchivo.GENERADO}' as "tipoArchivo"`,
      ])
      .where(
        'firmaAprobDocumento.codigoSolicitudAprobacion = :codigoSolicitudAprobacion',
        {
          codigoSolicitudAprobacion: requestUuid,
        }
      )

    return await query.getRawOne()
  }

  //  Solicitud de aprobación de archivo adjunto
  async buscarSolicitudAprobacionArchivoAdjuntoPorRequestUuid(
    requestUuid: string,
    transaction?: EntityManager
  ) {
    const repo = transaction
      ? transaction.getRepository(FirmaAprobArchivoAdjunto)
      : this.dataSource.getRepository(FirmaAprobArchivoAdjunto)

    const query = repo
      .createQueryBuilder('firmaAprobArchivoAdjunto')
      .innerJoin('firmaAprobArchivoAdjunto.archivoAdjunto', 'archivoAdjunto')
      .innerJoin('archivoAdjunto.documento', 'documento')
      .select([
        'firmaAprobArchivoAdjunto.id as id',
        'firmaAprobArchivoAdjunto.estado as estado',
        'firmaAprobArchivoAdjunto.validezLegal as "validezLegal"',
        'archivoAdjunto.idDocumento as "idDocumento"',
        'documento.fechaModificacion as "fechaModificacionDocumento"',
        `'${TipoArchivo.ADJUNTO}' as "tipoArchivo"`,
      ])
      .where(
        'firmaAprobArchivoAdjunto.codigoSolicitudAprobacion = :codigoSolicitudAprobacion',
        {
          codigoSolicitudAprobacion: requestUuid,
        }
      )

    return await query.getRawOne()
  }

  // Buscar el origen de la HR, en concreto si proviene de ventanilla digital(Plantilla 1)
  async buscarPlantillaPorIdDocumento(
    idDocumento: string,
    transaction?: EntityManager
  ) {
    const repo = this.dbObtenerRepo(transaction)

    const query = repo
      .createQueryBuilder('documento')
      .innerJoinAndSelect('documento.plantillaDoc', 'plantillaDoc')
      .select(['plantillaDoc.idPlantilla as "idPlantilla"'])
      .where('documento.id = :idDocumento', {
        idDocumento,
      })
      .andWhere('documento.estado != :estadoDocEliminado', {
        estadoDocEliminado: EstadoDocumento.ELIMINADO,
      })

    return await query.getRawOne()
  }

  // Cantidad de particpiantes de un documento
  async obtenerCantidadParticipantes(
    idDocumento: string,
    tiposParticipacion: Array<ParamTipoParticipacionDoc>,
    transaction?: EntityManager
  ) {
    const repo = transaction
      ? transaction.getRepository(ParticipanteDoc)
      : this.dataSource.getRepository(ParticipanteDoc)

    const query = repo
      .createQueryBuilder('participanteDoc')
      .where('participanteDoc.idDocumento = :idDocumento', {
        idDocumento,
      })
      .andWhere(
        'participanteDoc.tipoParticipacion IN(:...tiposParticipacion)',
        { tiposParticipacion }
      )

    return await query.getCount()
  }

  // Cantidad DE, VIA y PARA que ya han aprobado el documento generado
  async obtenerCantidadParticipantesQueAprobaron(
    idDocumento: string,
    tiposParticipacion: Array<ParamTipoParticipacionDoc>,
    transaction?: EntityManager
  ) {
    const repo = transaction
      ? transaction.getRepository(ParticipanteDoc)
      : this.dataSource.getRepository(ParticipanteDoc)

    const query = repo
      .createQueryBuilder('participanteDoc')
      .innerJoin(
        'participanteDoc.firmaAprobDocumentoList',
        'firmaAprobDocumentoList',
        `firmaAprobDocumentoList.estado = :estadoFirmaAprobList AND 
        firmaAprobDocumentoList.validezLegal = :validezLegal 
        AND firmaAprobDocumentoList.fechaFirmaAprobacion IS NOT NULL`,
        {
          estadoFirmaAprobList: EstadoFirmaAprobDocumento.COMPLETADO,
          validezLegal: ParamValidezLegal.CIUDADANIA_DIGITAL,
        }
      )
      .where('participanteDoc.idDocumento = :idDocumento', {
        idDocumento,
      })
      .andWhere(
        'participanteDoc.tipoParticipacion IN(:...tiposParticipacion)',
        { tiposParticipacion }
      )

    return await query.getCount()
  }

  //#endregion Aprobación de documentos con CD

  async buscarDocumentosFirmados(
    idDocumento: string,
    transaction?: EntityManager
  ) {
    return await this.dbObtenerRepo(transaction)
      .createQueryBuilder('documento')
      .leftJoinAndSelect('documento.archivoGenerado', 'archivoGenerado')
      .leftJoinAndSelect('documento.firmaAprobList', 'archivoAprobado')
      .select([
        'documento.id',
        'documento.estado',
        'archivoGenerado.id',
        'archivoGenerado.estado',
        'archivoGenerado.hashArchivo',
        'archivoGenerado.nombreFisico',
        'archivoAprobado.id',
        'archivoAprobado.estado',
      ])
      .where('documento.estado = :estado', { estado: EstadoDocumento.REVISADO })
      .andWhere('documento.id = :idDocumento', { idDocumento })
      .getOne()
  }

  async buscarAdjuntosFirmados(
    idDocumento: string,
    transaction?: EntityManager
  ) {
    return await this.dbObtenerRepo(transaction)
      .createQueryBuilder('documento')
      .leftJoinAndSelect('documento.archivoAdjuntoList', 'adjuntoList')
      .leftJoinAndSelect('adjuntoList.firmaAprobList', 'adjuntoFirmadoList')
      .select([
        'documento.id',
        'documento.estado',
        'adjuntoList.id',
        'adjuntoList.estado',
        'adjuntoList.nombreFisico',
        'adjuntoList.hashArchivo',
        'adjuntoFirmadoList.id',
        'adjuntoFirmadoList.estado',
      ])
      .where('documento.estado = :estado', { estado: EstadoDocumento.REVISADO })
      .andWhere('documento.id = :idDocumento', { idDocumento })
      .getOne()
  }

  /**
   * OBTENEMOS LOS DOCUMENTOS QUE SE PUEDE VISUALIZAR EN UNA HOJA DE RUTA
   * (SI FORMO PARTE DEL FLUJO TENGO ACCESO A TODOS LOS DOCUMENTOS)
   * (SI SOLICITO UNA ASOCIACIÓN SOLO VEO EL DOCUMENTO QUE GENERE)
   * (SI EL DOCUMENTO TODAVÍA NO ESTA APROBADO SOLO LO VEN LOS QUE FORMAN PARTE DEL FLUJO DE APROBACIÓN)
   * @param idHojaRuta id de la hoja de ruta que se obtendrán los documentos
   * @param paginacionQueryDto paginación
   * @param usuarioAuditoria usuario de auditoria
   * @param transaction
   */
  async obtenerDocumentosPorHojaRuta(
    idHojaRuta: string,
    paginacionQueryDto: FiltroDocumentosHojaRutaDto,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const repo = this.dbObtenerRepo(transaction)

    const {
      limite,
      saltar,
      tieneHojaRuta,
      hojaRutaEsCopia,
      idDocumentoPrincipalHR,
      participaEnHojaRuta,
      cite,
      orden,
      sentido,
      asunto,
      estado,
    } = paginacionQueryDto

    const query = repo
      .createQueryBuilder('documento')
      .leftJoin('documento.archivoGenerado', 'archivoGenerado')
      .leftJoin('documento.cite', 'cite')
      .innerJoin(
        'documento.hojaRutaDoc',
        'hojaRutaDoc',
        'hojaRutaDoc.idDocumento = documento.id'
      )
      .innerJoin(
        'hojaRutaDoc.hojaRuta',
        'hojaRuta',
        'hojaRuta.estado != :estadoHrEliminado AND hojaRuta.id = hojaRutaDoc.idHojaRuta',
        { estadoHrEliminado: EstadoHojaRuta.ELIMINADO }
      )
      .leftJoin(
        'documento.participantes',
        'participantes',
        'participantes.estado = :estadoParticipante',
        { estadoParticipante: EstadoParticipanteDoc.ACTIVO }
      )
      .leftJoin(
        'documento.plantillaDoc',
        'plantillaDoc',
        'plantillaDoc.id = documento.idPlantillaDocumento'
      )
      .leftJoin(
        'documento.revisionDoc',
        'revisionDoc',
        'revisionDoc.idDocumento = documento.id'
      )
      .leftJoin(
        'revisionDoc.revisiones',
        'revisiones',
        'revisiones.idRevisionDoc = revisionDoc.id AND revisiones.nroCiclo = revisionDoc.cicloActual'
      )
      .leftJoin(
        'revisiones.participanteDoc',
        'participanteDoc',
        'participanteDoc.estado = :estadoPartDoc AND participanteDoc.idDocumento = documento.id',
        { estadoPartDoc: EstadoParticipanteDoc.ACTIVO }
      )
      .leftJoin('documento.datos', 'datos', 'datos.idDocumento = documento.id')
      .leftJoin(
        'documento.solicitudSaliente',
        'solicitudSaliente',
        'solicitudSaliente.idDocumento = documento.id'
      )
      .select([
        'documento.id',
        'documento.estado',
        'documento.resumen',
        'documento.idCite',
        'documento.idPlantillaDocumento',
        'documento.idUsuarioPropietario',
        'documento.fechaCreacion',
        'documento.fechaModificacion',
        'cite.id',
        'cite.cite',
        'archivoGenerado.id',
        'archivoGenerado.nombreFisico',
        'hojaRutaDoc.id',
        'hojaRutaDoc.idDocumento',
        'hojaRutaDoc.fechaCreacion',
        'hojaRutaDoc.idHojaRuta',
        'hojaRuta.id',
        'hojaRuta.idCite',
        'hojaRuta.asunto',
        'hojaRuta.estado',
        'revisionDoc.id',
        'revisionDoc.cicloActual',
        'participantes.id',
        'participantes.idUsuario',
        'participantes.tipoParticipacion',
        'plantillaDoc.id',
        'plantillaDoc.datosPlantilla',
        'datos.id',
        'datos.clave',
        'datos.valor',
        'revisiones.id',
        'revisiones.estado',
        'revisiones.nroCiclo',
        'participanteDoc.id',
        'participanteDoc.estado',
        'participanteDoc.tipoParticipacion',
        'participanteDoc.idUsuario',
        'participanteDoc.idCargo',
        'solicitudSaliente.id',
        'solicitudSaliente.estadoSolicitud',
        'solicitudSaliente.datos',
      ])
      .take(limite)
      .skip(saltar)

    if (hojaRutaEsCopia && idDocumentoPrincipalHR) {
      query
        .orWhere((qb) => {
          qb.where('documento.id = :idDocumentoPrincipalHR', {
            idDocumentoPrincipalHR: idDocumentoPrincipalHR,
          }).orWhere('hojaRutaDoc.idHojaRuta = :idHojaRutaPri', {
            idHojaRutaPri: idHojaRuta,
          })
        })
        .andWhere('documento.estado != :estadoDocEliminado', {
          estadoDocEliminado: EstadoDocumento.ELIMINADO,
        })
    } else {
      query
        .where('hojaRutaDoc.idHojaRuta = :idHojaRuta', { idHojaRuta })
        .andWhere('documento.estado != :estadoDocEliminado', {
          estadoDocEliminado: EstadoDocumento.ELIMINADO,
        })
    }

    switch (orden) {
      case 'estado':
        query.addOrderBy('documento.estado', sentido)
        break
      case 'fechaCreacion':
        query.addOrderBy('documento.fechaCreacion', sentido)
        break
      case 'tipoDocumento':
        query.addOrderBy(`plantillaDoc.datosPlantilla`, sentido)
        break
      case 'asunto':
        query.addOrderBy(`documento.resumen`, sentido)
        break
      case 'cite':
        query.addOrderBy('cite.cite', sentido)
        break
      default:
        query.addOrderBy('documento.fechaModificacion', 'DESC')
    }

    query.andWhere(
      new Brackets((qb) => {
        if (tieneHojaRuta) {
          qb.andWhere(
            '(documento.idCite IS NOT NULL AND hojaRutaDoc.estado = :estadoHojaRutaDoc)',
            {
              estadoHojaRutaDoc: EstadoHojaRutaDocumento.ACTIVO,
            }
          ).orWhere(
            '(documento.idCite IS NULL AND documento.estado IN (:...estadoDocumentoAsociacion) AND participantes.idUsuario = :idUsuarioParticipanteTieneHR AND revisiones.idParticipanteDoc = participantes.id)',
            {
              estadoDocumentoAsociacion: [
                EstadoDocumento.EN_REVISION,
                EstadoDocumento.PENDIENTE_ASOCIACION,
              ],
              idUsuarioParticipanteTieneHR: usuarioAuditoria,
            }
          )
        } else {
          // AGREGAMOS LOS DOCUMENTOS PENDIENTES Y QUE EL EL USUARIO DE LA SESSION ESTE EN LOS PARTICIPANTES DEL DOCUMENTO
          qb.andWhere(
            'documento.idCite IS NULL AND (participantes.idUsuario = :idUsuarioParticipantePartHR AND participantes.id = revisiones.idParticipanteDoc AND revisiones.estado IN (:...estadoRevisiones)) AND documento.estado NOT IN (:...estadosDocumentosNoPuedeVer)',
            {
              estadosDocumentosNoPuedeVer: [EstadoDocumento.BORRADOR],
              idUsuarioParticipantePartHR: usuarioAuditoria,
              estadoRevisiones: [
                EstadoRevision.PENDIENTE,
                EstadoRevision.APROBADO,
              ],
            }
          )
          if (participaEnHojaRuta) {
            qb.orWhere(
              'documento.idCite IS NOT NULL AND hojaRutaDoc.estado = :estadoHojaRutaDoc',
              {
                estadoHojaRutaDoc: EstadoHojaRutaDocumento.ACTIVO,
              }
            )
          }
        }

        // AGREGAMOS LOS DOCUMENTOS PENDIENTES Y QUE EL PROPIETARIO SEA EL USUARIO DE LA SESIÓN
        qb.orWhere(
          'documento.idCite IS NULL AND documento.idUsuarioPropietario = :idUsuarioPropietario',
          {
            idUsuarioPropietario: usuarioAuditoria,
          }
        )
      })
    )

    if (cite) {
      query.andWhere('cite.cite ILIKE :cite', { cite: `%${cite}%` })
    }

    if (asunto) {
      this.whereUnaccent(
        query,
        "documento.resumen->>'asunto'",
        asunto,
        'asunto'
      )
    }

    if (estado) {
      query.andWhere('documento.estado = :estado', {
        estado,
      })
    }

    return await query.getManyAndCount()
  }

  async obtenerDocumentosCompartidosPorHojaRuta(
    idHojaRuta: string,
    paginacionQueryDto: FiltroDocumentosHojaRutaDto
  ) {
    // TODO - remover del select los campos que no se utilizan
    const {
      limite,
      saltar,
      hojaRutaEsCopia,
      idDocumentoPrincipalHR,
      cite,
      orden,
      sentido,
      asunto,
      estado,
    } = paginacionQueryDto
    const query = this.dataSource
      .getRepository(Documento)
      .createQueryBuilder('documento')
      .leftJoin('documento.archivoGenerado', 'archivoGenerado')
      .leftJoin('documento.cite', 'cite')
      .innerJoin(
        'documento.hojaRutaDoc',
        'hojaRutaDoc',
        'hojaRutaDoc.idDocumento = documento.id'
      )
      .innerJoin(
        'hojaRutaDoc.hojaRuta',
        'hojaRuta',
        'hojaRuta.estado != :estadoHrEliminado AND hojaRuta.id = hojaRutaDoc.idHojaRuta',
        { estadoHrEliminado: EstadoHojaRuta.ELIMINADO }
      )
      .leftJoin(
        'documento.participantes',
        'participantes',
        'participantes.estado = :estadoParticipante',
        { estadoParticipante: EstadoParticipanteDoc.ACTIVO }
      )
      .leftJoin(
        'documento.plantillaDoc',
        'plantillaDoc',
        'plantillaDoc.id = documento.idPlantillaDocumento'
      )
      .leftJoin(
        'documento.revisionDoc',
        'revisionDoc',
        'revisionDoc.idDocumento = documento.id'
      )
      .leftJoin(
        'revisionDoc.revisiones',
        'revisiones',
        'revisiones.idRevisionDoc = revisionDoc.id AND revisiones.nroCiclo = revisionDoc.cicloActual'
      )
      .leftJoin(
        'revisiones.participanteDoc',
        'participanteDoc',
        'participanteDoc.estado = :estadoPartDoc AND participanteDoc.idDocumento = documento.id',
        { estadoPartDoc: EstadoParticipanteDoc.ACTIVO }
      )
      .leftJoin('documento.datos', 'datos', 'datos.idDocumento = documento.id')
      .select([
        'documento.id',
        'documento.estado',
        'documento.resumen',
        'documento.idCite',
        'documento.idPlantillaDocumento',
        'documento.idUsuarioPropietario',
        'documento.fechaCreacion',
        'documento.fechaModificacion',
        'cite.id',
        'cite.cite',
        'archivoGenerado.id',
        'archivoGenerado.nombreFisico',
        'hojaRutaDoc.id',
        'hojaRutaDoc.idDocumento',
        'hojaRutaDoc.fechaCreacion',
        'hojaRutaDoc.idHojaRuta',
        'hojaRuta.id',
        'hojaRuta.idCite',
        'hojaRuta.asunto',
        'hojaRuta.estado',
        'revisionDoc.id',
        'revisionDoc.cicloActual',
        'participantes.id',
        'participantes.idUsuario',
        'participantes.tipoParticipacion',
        'plantillaDoc.id',
        'plantillaDoc.datosPlantilla',
        'datos.id',
        'datos.clave',
        'datos.valor',
        'revisiones.id',
        'revisiones.estado',
        'revisiones.nroCiclo',
        'participanteDoc.id',
        'participanteDoc.estado',
        'participanteDoc.tipoParticipacion',
        'participanteDoc.idUsuario',
        'participanteDoc.idCargo',
      ])
      .take(limite)
      .skip(saltar)

    if (hojaRutaEsCopia && idDocumentoPrincipalHR) {
      query
        .orWhere((qb) => {
          qb.where('documento.id = :idDocumentoPrincipalHR', {
            idDocumentoPrincipalHR: idDocumentoPrincipalHR,
          }).orWhere('hojaRutaDoc.idHojaRuta = :idHojaRutaPri', {
            idHojaRutaPri: idHojaRuta,
          })
        })
        .andWhere('documento.estado != :estadoDocEliminado', {
          estadoDocEliminado: EstadoDocumento.ELIMINADO,
        })
    } else {
      query
        .where('hojaRutaDoc.idHojaRuta = :idHojaRuta', { idHojaRuta })
        .andWhere('documento.estado != :estadoDocEliminado', {
          estadoDocEliminado: EstadoDocumento.ELIMINADO,
        })
    }

    switch (orden) {
      case 'estado':
        query.addOrderBy('documento.estado', sentido)
        break
      case 'fechaCreacion':
        query.addOrderBy('documento.fechaCreacion', sentido)
        break
      case 'tipoDocumento':
        query.addOrderBy(`plantillaDoc.datosPlantilla`, sentido)
        break
      case 'asunto':
        query.addOrderBy(`documento.resumen`, sentido)
        break
      case 'cite':
        query.addOrderBy('cite.cite', sentido)
        break
      default:
        query.addOrderBy('documento.fechaModificacion', 'DESC')
    }

    query.andWhere(
      new Brackets((qb) => {
        qb.andWhere(
          '(documento.idCite IS NOT NULL AND hojaRutaDoc.estado = :estadoHojaRutaDoc)',
          {
            estadoHojaRutaDoc: EstadoHojaRutaDocumento.ACTIVO,
          }
        )
      })
    )

    if (cite) {
      query.andWhere('cite.cite ILIKE :cite', { cite: `%${cite}%` })
    }

    if (asunto) {
      this.whereUnaccent(
        query,
        "documento.resumen->>'asunto'",
        asunto,
        'asunto'
      )
    }

    if (estado) {
      query.andWhere('documento.estado = :estado', {
        estado,
      })
    }

    return await query.getManyAndCount()
  }

  async obtenerTotalDocumentosPendientesUsuario(
    idUsuario: string,
    idCargo: string
  ) {
    const repo = this.dbObtenerRepo()

    const query = repo
      .createQueryBuilder('documento')
      .leftJoinAndSelect('documento.revisionDoc', 'revisionDoc')
      .leftJoinAndSelect('revisionDoc.revisiones', 'revisiones')
      .leftJoinAndSelect('revisiones.participanteDoc', 'participanteDoc')
      .where('documento.estado != :estadoDocEliminado', {
        estadoDocEliminado: EstadoDocumento.ELIMINADO,
      })

    query
      .where(
        new Brackets((qb) => {
          qb.andWhere('documento.estado IN (:...estadoPendiente)', {
            estadoPendiente: [
              EstadoDocumento.BORRADOR,
              EstadoDocumento.ASOCIACION_RECHAZADA,
              EstadoDocumento.OBSERVADO,
            ],
          })
            .andWhere('documento.idUsuarioPropietario = :idUsuario', {
              idUsuario,
            })
            // INDICA EL ORIGEN DEL DOCUMENTO (VDigital - VFisica - UsuarioInterno)
            .andWhere("documento.resumen->>'solicitante' = :solicitanteDoc", {
              solicitanteDoc: ParamSolicitante.USUARIO_INTERNO,
            })
        })
      )
      .orWhere(
        new Brackets((qb) => {
          qb.where('revisiones.estado = :estado', {
            estado: EstadoRevision.PENDIENTE,
          }).andWhere(
            'participanteDoc.idUsuario = :idUsuario AND participanteDoc.idCargo = :idCargo',
            { idUsuario, idCargo }
          )
        })
      )

    return await query.getCount()
  }

  async obtenerTotalDocumentosCreadosPorUsuarioMes(idUsuario: string) {
    const repo = this.dbObtenerRepo()

    const query = repo
      .createQueryBuilder('documento')
      .leftJoinAndSelect('documento.plantillaDoc', 'plantillaDoc')
      .select([
        'COUNT(documento.id) as total',
        "DATE_TRUNC('month', documento.fechaCreacion) as fecha",
      ])
      .where('documento.idUsuarioPropietario = :idUsuario', { idUsuario })
      .andWhere('documento.estado != :estadoDocEliminado', {
        estadoDocEliminado: EstadoDocumento.ELIMINADO,
      })
      // OMITIMOS LAS PLANTILLAS CREADAS POR VENTANILLA | VENTANILLA DIGITAL
      .andWhere('plantillaDoc.idPlantilla NOT IN (:...plantillas)', {
        plantillas: [
          ID_PLANTILLA_DOCUMENTO_EXTERNO_DIGITAL,
          ID_PLANTILLA_DOCUMENTO_EXTERNO_PRESENCIAL,
        ],
      })
      .groupBy('fecha')
      .orderBy('fecha', 'ASC')

    return await query.getRawMany()
  }

  async obtenerTotalDocumentos(
    estados: EstadoDocumento[],
    idOrganismo?: string,
    idRegional?: string
  ) {
    const repo = this.dbObtenerRepo()

    const query = repo
      .createQueryBuilder('documento')
      .where('documento.estado IN (:...estadoDoc)', {
        estadoDoc: estados,
      })

    if (idOrganismo) {
      query.andWhere('documento.idOrganismo = :idOrganismo', { idOrganismo })
    }

    if (idRegional) {
      query
        .leftJoinAndSelect('documento.organismo', 'organismo')
        .leftJoinAndSelect('organismo.organismoRegional', 'organismoRegional')
      query.andWhere('organismoRegional.idRegional = :idRegional', {
        idRegional,
      })
    }

    return await query.getCount()
  }

  async listarDocumentosPorPlantilla(
    paginacionQueryDto: FiltroDocumentoRepositorioDto,
    idOrganismo?: string
  ) {
    const {
      idTipoPlantilla,
      tipo,
      clasificacion,
      limite,
      saltar,
      orden,
      sentido,
      cite,
      asunto,
      estado,
      idUsuario,
    } = paginacionQueryDto
    const repo = this.dbObtenerRepo()

    const query = repo
      .createQueryBuilder('documento')
      .leftJoinAndSelect('documento.archivoGenerado', 'archivoGenerado')
      .leftJoinAndSelect('documento.revisionDoc', 'revisionDoc')
      .leftJoinAndSelect('documento.cite', 'cite')
      .leftJoinAndSelect('documento.datos', 'datos')
      .leftJoinAndSelect('documento.plantillaDoc', 'plantillaDoc')
      .innerJoinAndSelect('documento.hojaRutaDoc', 'hojaRutaDoc')
      .select([
        'documento.id',
        'documento.estado',
        'documento.resumen',
        'documento.idCite',
        'documento.idPlantillaDocumento',
        'documento.fechaCreacion',
        'documento.fechaModificacion',
        'cite.cite',
        'plantillaDoc.id',
        'plantillaDoc.idPlantilla',
      ])
      .where('documento.idCite IS NOT NULL')
      .take(limite)
      .skip(saltar)

    switch (orden) {
      case 'fechaCreacion':
        query.addOrderBy('documento.fechaCreacion', sentido)
        break
      case 'estado':
        query.addOrderBy('documento.estado', sentido)
        break
      default:
        query.addOrderBy('documento.id', 'ASC')
    }

    if (idUsuario) {
      query.andWhere('documento.idUsuarioPropietario = :idUsuario', {
        idUsuario: idUsuario,
      })
    }
    if (idOrganismo) {
      query.andWhere('documento.idOrganismo = :idOrganismo', { idOrganismo })
    }
    if (idTipoPlantilla) {
      query.andWhere(`plantillaDoc.idPlantilla = :idTipoPlantilla`, {
        idTipoPlantilla: idTipoPlantilla,
      })
    }
    if (cite) {
      query.andWhere('cite.cite ILIKE :cite', { cite: `%${cite}%` })
    }

    if (asunto) {
      this.whereUnaccent(
        query,
        "documento.resumen->>'asunto'",
        asunto,
        'asunto'
      )
    }
    if (estado) {
      query.andWhere('documento.estado = :estado', {
        estado: estado,
      })
    }
    if (tipo) {
      query.andWhere(
        `plantillaDoc.datosPlantilla -> 'tipo' = :tipoPlantillaDoc`,
        {
          tipoPlantillaDoc: tipo,
        }
      )
    }

    if (clasificacion) {
      this.whereUnaccent(
        query,
        "documento.resumen->>'clasificacion'",
        clasificacion,
        'clasificacion'
      )
    }

    return await query.getManyAndCount()
  }

  async listarIdsDocumentosPorPlantilla(
    paginacionQueryDto: FiltroDocumentoRepositorioDto,
    idOrganismo?: string
  ) {
    const { idTipoPlantilla, tipo, estado, idUsuario } = paginacionQueryDto
    const repo = this.dbObtenerRepo()

    const query = repo
      .createQueryBuilder('documento')
      .leftJoinAndSelect('documento.plantillaDoc', 'plantillaDoc')
      .select(['documento.id'])
      .where('documento.idCite IS NOT NULL')

    if (idUsuario) {
      query.andWhere('documento.idUsuarioPropietario = :idUsuario', {
        idUsuario: idUsuario,
      })
    }
    if (idOrganismo) {
      query.andWhere('documento.idOrganismo = :idOrganismo', { idOrganismo })
    }
    if (idTipoPlantilla) {
      query.andWhere(`plantillaDoc.idPlantilla = :idTipoPlantilla`, {
        idTipoPlantilla: idTipoPlantilla,
      })
    }
    if (estado) {
      query.andWhere('documento.estado = :estado', {
        estado: estado,
      })
    }
    if (tipo) {
      query.andWhere(
        `plantillaDoc.datosPlantilla -> 'tipo' = :tipoPlantillaDoc`,
        {
          tipoPlantillaDoc: tipo,
        }
      )
    }
    return await query.getMany()
  }
}
