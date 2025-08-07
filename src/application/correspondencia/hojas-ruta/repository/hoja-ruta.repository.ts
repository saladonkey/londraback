import { Injectable } from '@nestjs/common'
import { DataSource, EntityManager } from 'typeorm'
import { BaseRepository } from '../../../../common/base'
import { HojaRuta } from '../entity'
import {
  ParamSolicitante,
  ParamTipoParticipanteHR,
} from '../../../../common/constants/parametro.enum'
import { FiltroListaReferenciasHojaRutaDto } from '../dto'
import {
  EstadoHojaRuta,
  EstadoHojaRutaDocumento,
  EstadoParticipanteHojaRuta,
  OrigenHojaRuta,
} from '../constant'
import {
  EstadoDocumento,
  EstadoParticipanteDoc,
} from '../../documentos/constant'

@Injectable()
export class HojaRutaRepository extends BaseRepository<HojaRuta> {
  constructor(protected dataSource: DataSource) {
    super(dataSource, HojaRuta)
  }

  async crear(
    datos: Partial<HojaRuta>,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosGuardar = new HojaRuta({
      ...datos,
      usuarioCreacion: usuarioAuditoria,
    })
    return await this.dbCrearRegistro(datosGuardar, transaction)
  }

  async actualizar(
    id: string,
    datos: Partial<HojaRuta>,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosGuardar = new HojaRuta({
      ...datos,
      usuarioModificacion: usuarioAuditoria,
    })
    return await this.dbActualizarRegistro({ id }, datosGuardar, transaction)
  }

  async buscarParticipanteHojaRutaActivo(
    idHojaRuta: string,
    participante: {
      tipo: ParamTipoParticipanteHR
      ids: string[]
    },
    usuarioAuditoria: string
  ) {
    const query = this.dataSource
      .getRepository(HojaRuta)
      .createQueryBuilder('hojaRuta')

    if (participante.tipo === ParamTipoParticipanteHR.USUARIO) {
      query.innerJoinAndSelect(
        'hojaRuta.participantes',
        'participantes',
        `(
            participantes.tipoParticipante = '${ParamTipoParticipanteHR.USUARIO}' AND
            participantes.idTipoParticipante IN (:...idUsuario) AND participantes.estado = :estadoParticipante
        )`,
        {
          idUsuario: participante.ids,
          estadoParticipante: EstadoParticipanteHojaRuta.ACTIVO,
        }
      )
    }

    if (participante.tipo === ParamTipoParticipanteHR.CARGO) {
      query.innerJoinAndSelect(
        'hojaRuta.participantes',
        'participantes',
        `(
            participantes.tipoParticipante = '${ParamTipoParticipanteHR.CARGO}' AND
            participantes.idTipoParticipante IN (:...idCargo) AND
            participantes.idUsuario = :idUsuario AND participantes.estado = :estadoParticipante
        )`,
        {
          idCargo: participante.ids,
          idUsuario: usuarioAuditoria,
          estadoParticipante: EstadoParticipanteHojaRuta.ACTIVO,
        }
      )
    }

    if (participante.tipo === ParamTipoParticipanteHR.VENTANILLA) {
      query.innerJoinAndSelect(
        'hojaRuta.participantes',
        'participantes',
        `(
            participantes.tipoParticipante = '${ParamTipoParticipanteHR.VENTANILLA}' AND
            participantes.idTipoParticipante IN (:...idVentanilla) AND participantes.estado = :estadoParticipante
        )`,
        {
          idVentanilla: participante.ids,
          estadoParticipante: EstadoParticipanteHojaRuta.ACTIVO,
        }
      )
    }

    if (participante.tipo === ParamTipoParticipanteHR.GESTOR_CORRESPONDENCIA) {
      query.innerJoinAndSelect(
        'hojaRuta.participantes',
        'participantes',
        `(
            participantes.tipoParticipante = '${ParamTipoParticipanteHR.GESTOR_CORRESPONDENCIA}' AND
            participantes.idTipoParticipante IN (:...idGestorCorrespondencia) AND participantes.estado = :estadoParticipante
        )`,
        {
          idGestorCorrespondencia: participante.ids,
          estadoParticipante: EstadoParticipanteHojaRuta.ACTIVO,
        }
      )
    }

    if (participante.tipo === ParamTipoParticipanteHR.ENTIDAD) {
      query.innerJoinAndSelect(
        'hojaRuta.participantes',
        'participantes',
        `(
            participantes.tipoParticipante = '${ParamTipoParticipanteHR.ENTIDAD}' AND
            participantes.idTipoParticipante IN (:...idEntidad) AND participantes.estado = :estadoParticipante
        )`,
        {
          idEntidad: participante.ids,
          estadoParticipante: EstadoParticipanteHojaRuta.ACTIVO,
        }
      )
    }

    query.leftJoin('hojaRuta.cite', 'cite')
    query
      .select([
        'hojaRuta.id',
        'hojaRuta.asunto',
        'hojaRuta.idCite',
        'hojaRuta.estado',
        'cite.id',
        'cite.cite',
        'participantes.id',
        'participantes.tipoParticipante',
        'participantes.idTipoParticipante',
        'participantes.idUsuario',
        'participantes.estaConmigo',
        'participantes.participeEnHojaRuta',
        'participantes.bandeja',
        'participantes.derivadoPor',
        'participantes.derivadoA',
        'participantes.derivacionAutomaticaConfigurada',
      ])
      .where({ id: idHojaRuta })
      .andWhere('hojaRuta.estado != :estadoHR', {
        estadoHR: EstadoHojaRuta.ELIMINADO,
      })

    return await query.getOne()
  }

  /**
   * Detalle de hoja de ruta para los usuarios compartidos
   * @param idHojaRuta
   * @returns
   */
  async obtenerDetalleCompartido(idHojaRuta: string) {
    // TODO - remover del select los campos que no se utilizan
    const query = this.dataSource
      .getRepository(HojaRuta)
      .createQueryBuilder('hojaRuta')

    query
      .leftJoinAndSelect('hojaRuta.usuarioCierre', 'usuarioCierre')
      .leftJoinAndSelect('usuarioCierre.persona', 'personaCierre')
      .leftJoinAndSelect('hojaRuta.cargoCierre', 'cargoCierre')
      .leftJoinAndSelect('cargoCierre.organismo', 'organismoCierre')
      .leftJoinAndSelect('hojaRuta.usuarioReapertura', 'usuarioReapertura')
      .leftJoinAndSelect('usuarioReapertura.persona', 'personaReapertura')
      .leftJoinAndSelect('hojaRuta.cargoReapertura', 'cargoReapertura')
      .leftJoinAndSelect('cargoReapertura.organismo', 'organismoReapertura')
      .leftJoinAndSelect('hojaRuta.hojaRutaDocList', 'hojaRutaDocList')
      .leftJoinAndSelect(
        'hojaRutaDocList.documento',
        'documento',
        'documento.estado != :estadoDoc AND hojaRutaDocList.idDocumento = documento.id',
        { estadoDoc: EstadoHojaRuta.ELIMINADO }
      )
      .leftJoinAndSelect('documento.revisionDoc', 'revisionDoc')
      .leftJoinAndSelect('revisionDoc.revisiones', 'revisiones')
      .leftJoinAndSelect('hojaRuta.usuarioSolicitud', 'usuarioSolicitud')
      .leftJoinAndSelect('usuarioSolicitud.persona', 'personaSolicitud')
      .leftJoinAndSelect(
        'revisiones.participanteDoc',
        'participanteDoc',
        'participanteDoc.estado = :estadoPartDoc',
        { estadoPartDoc: EstadoParticipanteDoc.ACTIVO }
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
      .leftJoinAndSelect('documento.cite', 'citeDoc')
      .leftJoinAndSelect('documento.plantillaDoc', 'plantillaDoc')
      .leftJoinAndSelect('documento.datos', 'datos')
      .leftJoinAndSelect('documento.archivoGenerado', 'archivoGenerado')
      .leftJoinAndSelect('documento.archivoAdjuntoList', 'archivoAdjuntoList')
      .select([
        'hojaRuta.id',
        'hojaRuta.asunto',
        'hojaRuta.idCite',
        'hojaRuta.estado',
        'hojaRuta.motivoCierre',
        'hojaRuta.motivoReapertura',
        'hojaRuta.fechaReapertura',
        'hojaRuta.fechaCreacion',
        'hojaRuta.fechaSolicitud',
        'hojaRuta.solicitante',
        'hojaRuta.idUsuarioOrigen',
        'hojaRuta.idCargoOrigen',
        'hojaRuta.datosSolicitante',
        'hojaRuta.datosOrigen',
        'hojaRuta.origen',
        'hojaRuta.idVentanillaOrigen',
        'hojaRutaPadre.id',
        'citeHojaRutaPadre.id',
        'citeHojaRutaPadre.cite',
        'citeHR.id',
        'citeHR.cite',
        'citeHR.fechaCreacion',
        'citeHR.copia',
        'hojaRutaDocList.id',
        'hojaRutaDocList.estado',
        'documento.id',
        'documento.resumen',
        'documento.estado',
        'documento.fechaCreacion',
        'documento.fechaModificacion',
        'documento.idPlantillaDocumento',
        'documento.idUsuarioPropietario',
        'citeDoc.id',
        'citeDoc.cite',
        'plantillaDoc.id',
        'plantillaDoc.datosPlantilla',
        'datos.id',
        'datos.clave',
        'datos.valor',
        'archivoGenerado.id',
        'archivoGenerado.nombreFisico',
        'revisionDoc.id',
        'revisionDoc.cicloActual',
        'revisiones.id',
        'revisiones.estado',
        'participanteDoc.estado',
        'participanteDoc.tipoParticipacion',
        'participanteDoc.idUsuario',
        'participanteDoc.idCargo',
        'usuarioSolicitud.id',
        'personaSolicitud.id',
        'personaSolicitud.nombres',
        'personaSolicitud.primerApellido',
        'personaSolicitud.segundoApellido',
        'usuarioCierre.id',
        'personaCierre.id',
        'personaCierre.nombres',
        'personaCierre.primerApellido',
        'personaCierre.segundoApellido',
        'cargoCierre.id',
        'cargoCierre.nombre',
        'organismoCierre.id',
        'organismoCierre.nombre',
        'usuarioReapertura.id',
        'personaReapertura.id',
        'personaReapertura.nombres',
        'personaReapertura.primerApellido',
        'personaReapertura.segundoApellido',
        'cargoReapertura.id',
        'cargoReapertura.nombre',
        'organismoReapertura.id',
        'organismoReapertura.nombre',
      ])
      .where({ id: idHojaRuta })
      .andWhere('hojaRuta.estado != :estadoHR', {
        estadoHR: EstadoHojaRuta.ELIMINADO,
      })

    return await query.getOne()
  }

  async obtenerPorParticipante(
    idHojaRuta: string,
    participante: {
      tipo: ParamTipoParticipanteHR
      ids: string[]
    },
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const query = (transaction || this.dataSource)
      .getRepository(HojaRuta)
      .createQueryBuilder('hojaRuta')

    if (participante.tipo === ParamTipoParticipanteHR.USUARIO) {
      query.innerJoinAndSelect(
        'hojaRuta.participantes',
        'participantes',
        `(
            participantes.tipoParticipante = '${ParamTipoParticipanteHR.USUARIO}' AND
            participantes.idTipoParticipante IN (:...idUsuario)
        )`,
        { idUsuario: participante.ids }
      )
    }

    if (participante.tipo === ParamTipoParticipanteHR.CARGO) {
      query.innerJoinAndSelect(
        'hojaRuta.participantes',
        'participantes',
        `(
            participantes.tipoParticipante = '${ParamTipoParticipanteHR.CARGO}' AND
            participantes.idTipoParticipante IN (:...idCargo) AND
            participantes.idUsuario = :idUsuario
        )`,
        {
          idCargo: participante.ids,
          idUsuario: usuarioAuditoria,
        }
      )
    }

    if (participante.tipo === ParamTipoParticipanteHR.VENTANILLA) {
      query.innerJoinAndSelect(
        'hojaRuta.participantes',
        'participantes',
        `(
            participantes.tipoParticipante = '${ParamTipoParticipanteHR.VENTANILLA}' AND
            participantes.idTipoParticipante IN (:...idVentanilla)
        )`,
        {
          idVentanilla: participante.ids,
        }
      )
    }

    if (participante.tipo === ParamTipoParticipanteHR.GESTOR_CORRESPONDENCIA) {
      query.innerJoinAndSelect(
        'hojaRuta.participantes',
        'participantes',
        `(
            participantes.tipoParticipante = '${ParamTipoParticipanteHR.GESTOR_CORRESPONDENCIA}' AND
            participantes.idTipoParticipante IN (:...idGestorCorrespondencia)
        )`,
        {
          idGestorCorrespondencia: participante.ids,
        }
      )
    }

    if (participante.tipo === ParamTipoParticipanteHR.ENTIDAD) {
      query.innerJoinAndSelect(
        'hojaRuta.participantes',
        'participantes',
        `(
            participantes.tipoParticipante = '${ParamTipoParticipanteHR.ENTIDAD}' AND
            participantes.idTipoParticipante IN (:...idEntidad)
        )`,
        { idEntidad: participante.ids }
      )
    }

    query
      .leftJoinAndSelect('hojaRuta.usuarioCierre', 'usuarioCierre')
      .leftJoinAndSelect('usuarioCierre.persona', 'personaCierre')
      .leftJoinAndSelect('hojaRuta.cargoCierre', 'cargoCierre')
      .leftJoinAndSelect('cargoCierre.organismo', 'organismoCierre')
      .leftJoinAndSelect('hojaRuta.usuarioReapertura', 'usuarioReapertura')
      .leftJoinAndSelect('usuarioReapertura.persona', 'personaReapertura')
      .leftJoinAndSelect('hojaRuta.cargoReapertura', 'cargoReapertura')
      .leftJoinAndSelect('cargoReapertura.organismo', 'organismoReapertura')
      .leftJoinAndSelect(
        'hojaRuta.hojaRutaDocList',
        'hojaRutaDocList',
        'hojaRutaDocList.estado != :estadoHRDoc',
        {
          estadoHRDoc: EstadoHojaRutaDocumento.INACTIVO,
        }
      )
      .leftJoinAndSelect(
        'hojaRutaDocList.documento',
        'documento',
        'documento.estado != :estadoDoc AND hojaRutaDocList.idDocumento = documento.id',
        { estadoDoc: EstadoHojaRuta.ELIMINADO }
      )
      .leftJoinAndSelect('documento.revisionDoc', 'revisionDoc')
      .leftJoinAndSelect('revisionDoc.revisiones', 'revisiones')
      .leftJoinAndSelect('hojaRuta.usuarioSolicitud', 'usuarioSolicitud')
      .leftJoinAndSelect('usuarioSolicitud.persona', 'personaSolicitud')
      .leftJoinAndSelect(
        'revisiones.participanteDoc',
        'participanteDoc',
        'participanteDoc.estado = :estadoPartDoc',
        { estadoPartDoc: EstadoParticipanteDoc.ACTIVO }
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
      .leftJoinAndSelect('documento.cite', 'citeDoc')
      .leftJoinAndSelect('documento.plantillaDoc', 'plantillaDoc')
      .leftJoinAndSelect('documento.datos', 'datos')
      .leftJoinAndSelect('documento.archivoGenerado', 'archivoGenerado')
      .leftJoinAndSelect('documento.archivoAdjuntoList', 'archivoAdjuntoList')
      .leftJoinAndSelect(
        'hojaRuta.solicitudesExternasEntrada',
        'solicitudesExternasEntrada'
      )
      .select([
        'hojaRuta.id',
        'hojaRuta.asunto',
        'hojaRuta.idCite',
        'hojaRuta.estado',
        'hojaRuta.motivoCierre',
        'hojaRuta.motivoReapertura',
        'hojaRuta.fechaReapertura',
        'hojaRuta.fechaCreacion',
        'hojaRuta.fechaSolicitud',
        'hojaRuta.solicitante',
        'hojaRuta.idUsuarioOrigen',
        'hojaRuta.idCargoOrigen',
        'hojaRuta.datosSolicitante',
        'hojaRuta.datosOrigen',
        'hojaRuta.origen',
        'hojaRuta.idVentanillaOrigen',
        'hojaRutaPadre.id',
        'citeHojaRutaPadre.id',
        'citeHojaRutaPadre.cite',
        'citeHR.id',
        'citeHR.cite',
        'citeHR.fechaCreacion',
        'citeHR.copia',
        'participantes.id',
        'participantes.tipoParticipante',
        'participantes.idTipoParticipante',
        'participantes.idUsuario',
        'participantes.estaConmigo',
        'participantes.participeEnHojaRuta',
        'participantes.bandeja',
        'participantes.derivadoPor',
        'participantes.derivadoA',
        'participantes.derivacionAutomaticaConfigurada',
        'hojaRutaDocList.id',
        'hojaRutaDocList.estado',
        'documento.id',
        'documento.resumen',
        'documento.estado',
        'documento.fechaCreacion',
        'documento.fechaModificacion',
        'documento.idPlantillaDocumento',
        'documento.idUsuarioPropietario',
        'citeDoc.id',
        'citeDoc.cite',
        'plantillaDoc.id',
        'plantillaDoc.datosPlantilla',
        'datos.id',
        'datos.clave',
        'datos.valor',
        'archivoGenerado.id',
        'archivoGenerado.nombreFisico',
        'revisionDoc.id',
        'revisionDoc.cicloActual',
        'revisiones.id',
        'revisiones.estado',
        'participanteDoc.estado',
        'participanteDoc.tipoParticipacion',
        'participanteDoc.idUsuario',
        'participanteDoc.idCargo',
        'usuarioSolicitud.id',
        'personaSolicitud.id',
        'personaSolicitud.nombres',
        'personaSolicitud.primerApellido',
        'personaSolicitud.segundoApellido',
        'usuarioCierre.id',
        'personaCierre.id',
        'personaCierre.nombres',
        'personaCierre.primerApellido',
        'personaCierre.segundoApellido',
        'personaCierre.fotoPerfil',
        'personaCierre.genero',
        'cargoCierre.id',
        'cargoCierre.nombre',
        'organismoCierre.id',
        'organismoCierre.nombre',
        'usuarioReapertura.id',
        'personaReapertura.id',
        'personaReapertura.nombres',
        'personaReapertura.primerApellido',
        'personaReapertura.segundoApellido',
        'cargoReapertura.id',
        'cargoReapertura.nombre',
        'organismoReapertura.id',
        'organismoReapertura.nombre',
        'solicitudesExternasEntrada.id',
        'solicitudesExternasEntrada.descargasPendientes',
      ])
      .where({ id: idHojaRuta })
      .andWhere('hojaRuta.estado != :estadoHR', {
        estadoHR: EstadoHojaRuta.ELIMINADO,
      })

    return await query.getOne()
  }

  async eliminar(
    id: string,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosGuardar = new HojaRuta({
      estado: EstadoHojaRuta.ELIMINADO,
      usuarioModificacion: usuarioAuditoria,
    })
    const repo = this.dbObtenerRepo(transaction)
    return await repo
      .createQueryBuilder()
      .update()
      .set(datosGuardar)
      .where('id = :id', { id })
      .andWhere('idCite IS NULL')
      .execute()
  }

  async buscarPorId(id: string, transaction?: EntityManager) {
    const repo = this.dbObtenerRepo(transaction)

    const query = repo
      .createQueryBuilder('hojaRuta')
      .leftJoinAndSelect('hojaRuta.hojaRutaDocList', 'hojaRutaDocList')
      .leftJoinAndSelect(
        'hojaRutaDocList.documento',
        'documento',
        'documento.estado != :estadoDocEliminado',
        { estadoDocEliminado: EstadoDocumento.ELIMINADO }
      )
      .leftJoinAndSelect('hojaRuta.cite', 'cite')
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
      .select([
        'hojaRuta.id',
        'hojaRuta.datosSolicitante',
        'hojaRuta.estado',
        'hojaRuta.asunto',
        'hojaRuta.idUsuarioCierre',
        'hojaRuta.idCargoCierre',
        'hojaRuta.estaCon',
        'hojaRuta.origen',
        'hojaRuta.idUsuarioOrigen',
        'hojaRuta.idCite',
        'hojaRuta.fechaCierre',
        'hojaRuta.motivoCierre',
        'hojaRuta.datosOrigen',
        'hojaRuta.usuarioCreacion',
        'cite.id',
        'cite.cite',
        'hojaRutaDocList.id',
        'hojaRutaDocList.idDocumento',
        'documento.id',
        'documento.estado',
        'documento.idUsuarioPropietario',
        'hojaRutaPadre.id',
        'citeHojaRutaPadre.id',
        'citeHojaRutaPadre.cite',
      ])
      .where('hojaRuta.estado != :estadoHrEliminado', {
        estadoHrEliminado: EstadoHojaRuta.ELIMINADO,
      })
      .andWhere('hojaRuta.id = :id', { id })

    return await query.getOne()
  }

  async buscarPorIdConEtiquetas(id: string, transaction?: EntityManager) {
    const repo = this.dbObtenerRepo(transaction)
    const query = repo
      .createQueryBuilder('hojaRuta')
      .leftJoinAndSelect('hojaRuta.participantes', 'participantes')
      .leftJoinAndSelect(
        'participantes.etiquetaParticipanteHRList',
        'etiquetaParticipanteHRList'
      )
      .select([
        'hojaRuta.id',
        'hojaRuta.estado',
        'participantes.id',
        'etiquetaParticipanteHRList.id',
        'etiquetaParticipanteHRList.idEtiqueta',
      ])
      .where('hojaRuta.estado != :estadoHrEliminado', {
        estadoHrEliminado: EstadoHojaRuta.ELIMINADO,
      })
      .andWhere('hojaRuta.id = :id', { id })
    return await query.getOne()
  }

  /**
   * A partir de una hoja de ruta obtenemos al usuario que inicio el flujo además de obtener
   * a todos los participantes propietarios de las hojas de ruta que se agruparon a la seleccionada
   * @param idHojaRuta id de la hoja de ruta
   * @param origenHR
   * @param transaction
   */
  async buscarPropietariosHojaRutaConAsociaciones(
    idHojaRuta: string,
    origenHR?: OrigenHojaRuta[],
    transaction?: EntityManager
  ) {
    const repo = this.dbObtenerRepo(transaction)

    const query = repo
      .createQueryBuilder('hojaRuta')
      .innerJoin('hojaRuta.cite', 'cite', 'cite.id  = hojaRuta.idCite')

      .leftJoinAndSelect(
        'hojaRuta.agrupacionHRList',
        'agrupacionHRList',
        'agrupacionHRList.idHojaRuta = :hojaRutaAgrupada',
        { hojaRutaAgrupada: idHojaRuta }
      )
      .leftJoinAndSelect(
        'agrupacionHRList.hojaRutaFinalizada',
        'hojaRutaAgrupadaFinalizada',
        'hojaRutaAgrupadaFinalizada.estado != :estadoHRAgrupadaEliminada',
        { estadoHRAgrupadaEliminada: EstadoHojaRuta.ELIMINADO }
      )
      .leftJoin(
        'hojaRutaAgrupadaFinalizada.cite',
        'citeHRFinalizada',
        'citeHRFinalizada.id = hojaRutaAgrupadaFinalizada.idCite'
      )
      .select([
        'hojaRuta.id',
        'hojaRuta.asunto',
        'hojaRuta.solicitante',
        'hojaRuta.origen',
        'hojaRuta.datosSolicitante',
        'cite.id',
        'cite.cite',
        'agrupacionHRList.id',
        'agrupacionHRList.idHojaRutaFinalizada',

        'hojaRutaAgrupadaFinalizada.id',
        'hojaRutaAgrupadaFinalizada.origen',
        'hojaRutaAgrupadaFinalizada.solicitante',
        'hojaRutaAgrupadaFinalizada.datosSolicitante',
        'citeHRFinalizada.id',
        'citeHRFinalizada.cite',
      ])
      .where(
        'hojaRuta.id = :idHojaRuta AND hojaRuta.estado != :estadoHrEliminado',
        {
          idHojaRuta,
          estadoHrEliminado: EstadoHojaRuta.ELIMINADO,
        }
      )

    if (origenHR && origenHR.length > 0) {
      query.andWhere('hojaRuta.origen IN (:...origenHR)', { origenHR })
    }

    return await query.getOne()
  }

  async buscarHojaRutaPorCite(citeHR: string, transaction?: EntityManager) {
    const repo = this.dbObtenerRepo(transaction)

    const query = repo
      .createQueryBuilder('hojaRuta')
      .innerJoinAndSelect('hojaRuta.cite', 'cite')
      .select([
        'hojaRuta.id',
        'hojaRuta.asunto',
        'hojaRuta.estado',
        'hojaRuta.estaCon',
        'hojaRuta.origen',
        'cite.id',
        'cite.cite',
      ])
      .where(
        'cite.cite = UPPER(:citeHR) AND hojaRuta.estado != :estadoHrEliminada',
        {
          citeHR,
          estadoHrEliminada: EstadoHojaRuta.ELIMINADO,
        }
      )

    return await query.getOne()
  }

  async buscarHojasRutaParaReferencias(
    filtroBusqueda: FiltroListaReferenciasHojaRutaDto,
    referenciasExistentes: string[] | undefined,
    transaction?: EntityManager
  ) {
    const { idHojaRuta, filtro } = filtroBusqueda

    const repo = this.dbObtenerRepo(transaction)

    const query = repo
      .createQueryBuilder('hojaRuta')
      .innerJoin('hojaRuta.cite', 'cite')
      .select(['hojaRuta.id', 'cite.id', 'cite.cite'])
      .where('hojaRuta.estado IN (:...estado)', {
        estado: [EstadoHojaRuta.EN_PROCESO],
      })

    if (idHojaRuta) {
      query.andWhere('hojaRuta.id != :idHojaRuta', {
        idHojaRuta: idHojaRuta,
      })
    }

    if (referenciasExistentes && referenciasExistentes?.length > 0) {
      query.andWhere('hojaRuta.id NOT IN (:...referenciasExistentes)', {
        referenciasExistentes: referenciasExistentes,
      })
    }

    if (filtro) {
      this.whereUnaccent(query, 'cite.cite', filtro, 'filtro')
    }

    return await query.getManyAndCount()
  }

  async obtenerTotalHojasRutaPorOrigen() {
    const repo = this.dataSource.getRepository(HojaRuta)

    const query = repo
      .createQueryBuilder('hojaRuta')
      .select([
        'COUNT(hojaRuta.id) as total',
        "DATE_TRUNC('month', hojaRuta.fechaCreacion) as fecha",
        'hojaRuta.origen as origen',
      ])
      .where('hojaRuta.estado != :estadoHrEliminada', {
        estadoHrEliminada: EstadoHojaRuta.ELIMINADO,
      })
      .groupBy('fecha, origen')
      .orderBy('fecha', 'ASC')

    return await query.getRawMany()
  }

  async obtenerTotalHojasRutaCreadasPorUsuario(idUsuario: string) {
    const repo = this.dataSource.getRepository(HojaRuta)

    const query = repo
      .createQueryBuilder('hojaRuta')
      .select([
        'COUNT(hojaRuta.id) as total',
        "DATE_TRUNC('month', hojaRuta.fechaCreacion) as fecha",
      ])
      .where(
        'hojaRuta.idUsuarioOrigen = :idUsuario AND hojaRuta.estado != :estadoHrEliminada',
        { idUsuario, estadoHrEliminada: EstadoHojaRuta.ELIMINADO }
      )
      .groupBy('fecha')
      .orderBy('fecha', 'ASC')

    return await query.getRawMany()
  }

  async obtenerTotalHojasRutaCreadasPorVentanilla(
    idVentanilla: string,
    origen: OrigenHojaRuta[],
    idUsuario: string
  ) {
    const repo = this.dataSource.getRepository(HojaRuta)
    const query = repo
      .createQueryBuilder('hojaRuta')
      .where('hojaRuta.estado != :estadoHrEliminada', {
        estadoHrEliminada: EstadoHojaRuta.ELIMINADO,
      })
      .andWhere('hojaRuta.idVentanillaOrigen = :idVentanilla', { idVentanilla })
      .andWhere('hojaRuta.idUsuarioOrigen = :idUsuario', { idUsuario })
      .andWhere('hojaRuta.origen IN (:...origenHR)', {
        origenHR: origen,
      })

    return await query.getCount()
  }

  async obtenerTotalHojasRuta(
    origen: OrigenHojaRuta[],
    estados: EstadoHojaRuta[],
    idRegional?: string,
    idOrganismo?: string,
    transaction?: EntityManager
  ) {
    const repo = this.dbObtenerRepo(transaction)
    const query = repo
      .createQueryBuilder('hojaRuta')
      .where('hojaRuta.estado != :estadoHrEliminada', {
        estadoHrEliminada: EstadoHojaRuta.ELIMINADO,
      })
      .andWhere('hojaRuta.origen IN (:...origenHR)', {
        origenHR: origen,
      })
      .andWhere('hojaRuta.estado IN (:...estadoHR)', {
        estadoHR: estados,
      })

    if (idRegional) {
      query
        .leftJoinAndSelect('hojaRuta.organismo', 'organismo')
        .innerJoinAndSelect('organismo.organismoRegional', 'organismoRegional')
      query.andWhere('organismoRegional.idRegional = :idRegional', {
        idRegional,
      })
    }

    if (idOrganismo) {
      query.andWhere('hojaRuta.idOrganismo = :idOrganismo', { idOrganismo })
    }

    return await query.getCount()
  }

  async obtenerTotalHojasRutaPorUsuarioVentanilla(
    solicitantes: ParamSolicitante[],
    origen: OrigenHojaRuta[],
    idUsuario: string
  ) {
    const repo = this.dbObtenerRepo()

    const query = repo
      .createQueryBuilder('hojaRuta')
      .select([
        'COUNT(hojaRuta.id) as total',
        'hojaRuta.solicitante as solicitante',
        "DATE_TRUNC('month', hojaRuta.fechaCreacion) as fecha",
      ])
      .where('hojaRuta.estado != :estadoHrEliminada', {
        estadoHrEliminada: EstadoHojaRuta.ELIMINADO,
      })
      .andWhere('hojaRuta.solicitante IN (:...solicitantes)', { solicitantes })
      .andWhere('hojaRuta.idUsuarioOrigen = :idUsuario', { idUsuario })
      .andWhere('hojaRuta.origen IN (:...origenHR)', { origenHR: origen })
      .groupBy('solicitante, fecha')
      .orderBy('fecha', 'ASC')

    return await query.getRawMany()
  }
}
