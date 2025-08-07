import { Injectable } from '@nestjs/common'
import { DataSource, EntityManager } from 'typeorm'
import { ParticipanteDoc } from '../entity'
import { BaseRepository } from '../../../../common/base'
import { EstadoDocumento, EstadoParticipanteDoc } from '../constant'
import {
  Compartido,
  ParamTipoParticipacionDoc,
} from '../../../../common/constants/parametro.enum'
import dayjs from 'dayjs'
import { FiltroMisDocumentosDto } from '../dto'
import { EstadoHojaRuta } from '../../hojas-ruta/constant'
import { UsuarioCargoEstado } from '../../../admin/cargos/constant'

@Injectable()
export class ParticipanteDocRepository extends BaseRepository<ParticipanteDoc> {
  constructor(protected dataSource: DataSource) {
    super(dataSource, ParticipanteDoc)
  }

  async crear(
    datos: Partial<ParticipanteDoc>,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const ordenPorTipoParticipacion =
      datos.tipoParticipacion === ParamTipoParticipacionDoc.DE
        ? 1000
        : datos.tipoParticipacion === ParamTipoParticipacionDoc.VIA
          ? 2000
          : datos.tipoParticipacion === ParamTipoParticipacionDoc.PARA
            ? 3000
            : datos.tipoParticipacion ===
                ParamTipoParticipacionDoc.PARA_ASOCIACION
              ? 4000
              : datos.tipoParticipacion === ParamTipoParticipacionDoc.SISTEMA
                ? 5000
                : 0

    const datosGuardar = new ParticipanteDoc({
      ...datos,
      ordenParticipacion:
        ordenPorTipoParticipacion + (datos.ordenParticipacion || 0),
      usuarioCreacion: usuarioAuditoria,
    })
    return await this.dbCrearRegistro(datosGuardar, transaction)
  }

  async buscarParticipanteDoc(
    idDocumento: string,
    idUsuario: string | undefined,
    tipoParticipacion: ParamTipoParticipacionDoc,
    idCargo: string | null,
    estado?: EstadoParticipanteDoc,
    transaction?: EntityManager
  ) {
    const repo = transaction
      ? transaction.getRepository(ParticipanteDoc)
      : this.dataSource.getRepository(ParticipanteDoc)

    const filtro = {
      idDocumento,
      idUsuario,
      tipoParticipacion,
      ...(idCargo && { idCargo }),
      ...(estado && { estado }),
    }

    return await repo.findOne({
      where: filtro,
    })
  }

  async actualizarParticipanteDoc(
    id: string,
    datos: Partial<ParticipanteDoc>,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const ordenPorTipoParticipacion =
      datos.tipoParticipacion === ParamTipoParticipacionDoc.DE
        ? 1000
        : datos.tipoParticipacion === ParamTipoParticipacionDoc.VIA
          ? 2000
          : datos.tipoParticipacion === ParamTipoParticipacionDoc.PARA
            ? 3000
            : datos.tipoParticipacion ===
                ParamTipoParticipacionDoc.PARA_ASOCIACION
              ? 4000
              : 0

    const datosGuardar = new ParticipanteDoc({
      ...datos,
      ordenParticipacion:
        ordenPorTipoParticipacion + (datos.ordenParticipacion || 0),
      usuarioModificacion: usuarioAuditoria,
    })
    return await this.dbActualizarRegistro({ id }, datosGuardar, transaction)
  }

  async listarParticipantesPorDocumento(
    idDocumento: string,
    cicloActual: number,
    estado?: EstadoParticipanteDoc,
    transaction?: EntityManager
  ) {
    const repo = transaction
      ? transaction.getRepository(ParticipanteDoc)
      : this.dataSource.getRepository(ParticipanteDoc)

    const query = repo
      .createQueryBuilder('participanteDoc')
      .leftJoinAndSelect(
        'participanteDoc.revisionList',
        'revisionList',
        'revisionList.nroCiclo = :nroCiclo',
        {
          nroCiclo: cicloActual,
        }
      )
      .leftJoinAndSelect('participanteDoc.usuario', 'usuario')
      .leftJoinAndSelect('usuario.persona', 'persona')
      .leftJoinAndSelect('participanteDoc.cargo', 'cargo')
      .leftJoinAndSelect(
        'cargo.usuarioCargo',
        'usuarioCargo',
        'usuarioCargo.estado = :estadoUsuarioCargo',
        { estadoUsuarioCargo: UsuarioCargoEstado.ACTIVO }
      )
      .leftJoinAndSelect('cargo.organismo', 'organismo')
      .leftJoinAndSelect('organismo.organismoRegional', 'organismoRegional')
      .select([
        'participanteDoc',
        'revisionList',
        'cargo.id',
        'cargo.nombre',
        'cargo.tipo',
        'cargo.idOrganismo',
        'usuarioCargo.id',
        'usuarioCargo.tipoAsignacion',
        'usuarioCargo.estado',
        'organismo.id',
        'usuario.id',
        'persona.nombres',
        'persona.primerApellido',
        'persona.segundoApellido',
        'persona.genero',
        'persona.fotoPerfil',
        'organismoRegional.id',
        'organismoRegional.idRegional',
      ])
      .where('participanteDoc.idDocumento = :idDocumento', { idDocumento })
      .orderBy('participanteDoc.ordenParticipacion', 'ASC')

    if (estado) {
      query.andWhere('participanteDoc.estado = :estado', {
        estado,
      })
    }

    return await query.getMany()
  }

  async listarMisDocumentos(
    filtros: FiltroMisDocumentosDto,
    participante: {
      idsTipo: string[]
    },
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const {
      orden,
      sentido,
      limite,
      saltar,
      asunto,
      cite,
      fechaIni,
      fechaFin,
      tipoDocumentoLista,
      clasificacionLista,
      hojarutaCite,
      hojarutaAsunto,
      fechaIniHojaRuta,
      fechaFinHojaRuta,
      compartido,
      accionRealizada,
    } = filtros

    const repo = this.dbObtenerRepo(transaction)

    const query = repo
      .createQueryBuilder('participanteDoc')
      .innerJoinAndSelect(
        'participanteDoc.documento',
        'documento',
        'documento.idCite IS NOT NULL AND participanteDoc.idDocumento = documento.id AND documento.estado != :estadoDocEliminado',
        {
          estadoDocEliminado: EstadoDocumento.ELIMINADO,
        }
      )
      .innerJoinAndSelect(
        'documento.archivoGenerado',
        'archivoGenerado',
        'archivoGenerado.idDocumento = documento.id'
      )
      .innerJoinAndSelect(
        'documento.plantillaDoc',
        'plantillaDoc',
        'plantillaDoc.id = documento.idPlantillaDocumento'
      )
      .innerJoinAndSelect(
        'documento.hojaRutaDoc',
        'hojaRutaDoc',
        'hojaRutaDoc.idDocumento = documento.id'
      )
      .innerJoinAndSelect(
        'hojaRutaDoc.hojaRuta',
        'hojaRuta',
        'hojaRuta.id = hojaRutaDoc.idHojaRuta AND hojaRuta.estado != :estadoHrEliminado',
        {
          estadoHrEliminado: EstadoHojaRuta.ELIMINADO,
        }
      )
      .innerJoinAndSelect('hojaRuta.cite', 'cite', 'hojaRuta.idCite = cite.id')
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
        'participantes',
        'participantes.idDocumento = documento.id AND participantes.estado = :estadoParticipanteActivo',
        {
          estadoParticipanteActivo: EstadoParticipanteDoc.ACTIVO,
        }
      )
      .select([
        'participanteDoc.id',
        'participanteDoc.idDocumento',
        'participanteDoc.tipoParticipacion',
        'participanteDoc.estado',
        'participanteDoc.ordenParticipacion',
        'documento.id',
        'documento.idCite',
        'documento.resumen',
        'documento.fechaCreacion',
        'documento.fechaModificacion',
        'documento.estado',
        'documento.config',
        'documento.cantidadUsuariosCompartidos',
        'documento.idUsuarioPropietario',
        'archivoGenerado.id',
        'archivoGenerado.nombreFisico',
        'plantillaDoc.id',
        'plantillaDoc.datosPlantilla',
        'hojaRutaDoc.id',
        'hojaRuta.asunto',
        'hojaRuta.id',
        'hojaRutaPadre.id',
        'cite.id',
        'cite.copia',
        'citeHojaRutaPadre.id',
        'citeHojaRutaPadre.cite',
        'participantes.id',
        'participantes.idUsuario',
        'participantes.tipoParticipacion',
      ])
      .where('participanteDoc.estado = :estado', {
        estado: EstadoParticipanteDoc.ACTIVO,
      })
      .andWhere(
        'participanteDoc.idUsuario = :idUsuario AND participanteDoc.idCargo IN (:...cargosUsuario)',
        {
          idUsuario: usuarioAuditoria,
          cargosUsuario: participante.idsTipo,
        }
      )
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
    //filtro documentos
    if (cite) {
      query.andWhere("documento.resumen->'compCite'->>'cite' ILIKE :cite", {
        cite: `%${cite}%`,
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
    //filtro hojas de ruta
    if (hojarutaCite) {
      query.andWhere(
        "documento.resumen->'compCite'->>'hojaRuta' ILIKE :citeHR",
        {
          citeHR: `%${hojarutaCite}%`,
        }
      )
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
        'participanteDoc.tipoParticipacion IN (:...accionRealizada)',
        {
          accionRealizada: accionRealizadaList,
        }
      )
    } else {
      // EVITAMOS QUE LA INFORMACIÓN SE DUPLIQUE EN EL PARTICIPANTE PROPIETARIO Y EL PARTICIPANTE DE
      query.andWhere(
        'participanteDoc.tipoParticipacion IN (:...tipoParticipacion)',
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

  async eliminarParticipanteDoc(
    idDocumento: string,
    idUsuario: string,
    idTipoParticipante: string | null,
    tipoParticipacion: ParamTipoParticipacionDoc,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosActualizar = new ParticipanteDoc({
      estado: EstadoParticipanteDoc.INACTIVO,
      usuarioModificacion: usuarioAuditoria,
    })

    const where = {
      idDocumento,
      ...(idTipoParticipante ? { idCargo: idTipoParticipante } : {}),
      tipoParticipacion: tipoParticipacion,
      idUsuario,
    }

    return await this.dbActualizarRegistro(where, datosActualizar, transaction)
  }

  async buscarParticipacion(
    idDocumento: string,
    idUsuario: string,
    transaction?: EntityManager
  ) {
    return await this.dbObtenerRepo(transaction)
      .createQueryBuilder('participacion')
      .where('participacion.idDocumento = :idDocumento', { idDocumento })
      .andWhere('participacion.idUsuario = :idUsuario', { idUsuario })
      .andWhere('participacion.tipoParticipacion <> :tipoPropietario', {
        tipoPropietario: ParamTipoParticipacionDoc.PROPIETARIO,
      })
      .andWhere('participacion.tipoParticipacion <> :tipoAsociacion', {
        tipoAsociacion: ParamTipoParticipacionDoc.PARA_ASOCIACION,
      })
      .getOne()
  }
}
