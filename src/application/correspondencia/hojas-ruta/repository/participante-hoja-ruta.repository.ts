import { Injectable } from '@nestjs/common'
import { Brackets, DataSource, EntityManager } from 'typeorm'
import { BaseRepository } from '../../../../common/base'
import { ParticipanteHojaRuta } from '../entity'
import {
  Compartido,
  GrupoParam,
  ParamBandeja,
  ParamTipoParticipanteHR,
} from '../../../../common/constants/parametro.enum'
import { ParticipanteAuditoria } from '../../../../common/dto/abstract-controller.dto'
import dayjs from 'dayjs'
import {
  EstadoHojaRuta,
  EstadoParticipanteHojaRuta,
  OrigenHojaRuta,
} from '../constant'
import { Ventanilla } from '../../../admin/ventanillas/entity'
import { Usuario } from '../../../../core/usuario/entity/usuario.entity'
import { Entidad } from '../../../admin/entidades/entity'
import { Cargo } from '../../../admin/cargos/entity'
import { GestorCorrespondencia } from '../../../admin/gestores-correspondencia/entity'
import { TareasHojaRutaType } from '../types'
import { MENSAJE_HOJA_RUTA_SIN_CITE } from '../../../../common/constants'
import { EstadoDocumento } from '../../documentos/constant'
import { EtiquetaParticipanteHR } from '../../etiquetas/entity'

@Injectable()
export class ParticipanteHojaRutaRepository extends BaseRepository<ParticipanteHojaRuta> {
  constructor(protected dataSource: DataSource) {
    super(dataSource, ParticipanteHojaRuta)
  }

  async crear(
    datos: Partial<ParticipanteHojaRuta>,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosGuardar = new ParticipanteHojaRuta({
      ...datos,
      usuarioCreacion: usuarioAuditoria,
    })
    return await this.dbCrearRegistro(datosGuardar, transaction)
  }

  async listarPorParticipante(
    paginacionQueryDto: {
      limite: number
      saltar: number
      filtro?: string
      bandeja?: ParamBandeja
      estadosHojaRuta?: string[]
      asunto?: string
      hojaRuta?: string
      idHojaRuta?: string
      orden?: string
      sentido?: 'ASC' | 'DESC'
      //filtro tareas hoja de ruta
      accionRealizadaList?: string[]
      tarea?: string
      tareaUsuario?: string
      fechaIniTarea?: string
      fechaFinTarea?: string
      //filtro derivado por
      derivadoPor?: string
      proveidoPor?: string
      fechaIniDerivadoPor?: string
      fechaFinDerivadoPor?: string
      //filtro derivado a
      derivadoA?: string
      proveidoA?: string
      fechaIniDerivadoA?: string
      fechaFinDerivadoA?: string
      //filtro cerrado por
      fechaIniCerradoPor?: string
      fechaFinCerradoPor?: string
      //filtro ventanilla fisica
      tipoRemitenteLista?: Array<string>
      ventanillaLista?: Array<string>
      remitente?: string
      fechaIniRecepcionado?: string
      fechaFinRecepcionado?: string
      //fecha solicitud
      fechaIniSolicitud?: string
      fechaFinSolicitud?: string
      //filtro etiquetas
      etiqueta?: string[]
      compartido?: Compartido
    },
    idsCargos: string[],
    participante: ParticipanteAuditoria,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const {
      limite,
      saltar,
      filtro,
      estadosHojaRuta,
      asunto,
      hojaRuta,
      idHojaRuta,
      orden,
      sentido,
      //filtro tareas hoja de ruta
      accionRealizadaList,
      tarea,
      tareaUsuario,
      fechaIniTarea,
      fechaFinTarea,
      //filtro derivado por
      derivadoPor,
      proveidoPor,
      fechaIniDerivadoPor,
      fechaFinDerivadoPor,
      //filtro derivado a
      derivadoA,
      proveidoA,
      fechaIniDerivadoA,
      fechaFinDerivadoA,
      //filtro cerrado por
      fechaIniCerradoPor,
      fechaFinCerradoPor,
      //filtro ventanilla fisica
      tipoRemitenteLista,
      ventanillaLista,
      remitente,
      fechaIniRecepcionado,
      fechaFinRecepcionado,
      //fecha solicitud
      fechaIniSolicitud,
      fechaFinSolicitud,
      //etiqueta
      etiqueta,
      compartido,
    } = paginacionQueryDto
    const query = (transaction || this.dataSource)
      .getRepository(ParticipanteHojaRuta)
      .createQueryBuilder('participantes')
      .innerJoinAndSelect(
        'participantes.hojaRuta',
        'hojaRuta',
        'hojaRuta.estado != :estadoEliminado',
        {
          estadoEliminado: EstadoHojaRuta.ELIMINADO,
        }
      )
      .leftJoinAndSelect('hojaRuta.participantes', 'participantesHR')
      .leftJoinAndSelect(
        'participantes.etiquetaParticipanteHRList',
        'etiquetaParticipanteHRList'
      )
      .leftJoinAndMapOne(
        'participantes.participanteTipoCargo',
        Cargo,
        'tipoCargoParticipante',
        'tipoCargoParticipante.id = participantes.idTipoParticipante AND participantes.tipoParticipante = :tipoCargo',
        { tipoCargo: ParamTipoParticipanteHR.CARGO }
      )
      .leftJoinAndSelect('hojaRuta.usuarioCierre', 'usuarioCierre')
      .leftJoinAndSelect('usuarioCierre.persona', 'personaCierre')
      .leftJoinAndSelect('hojaRuta.cargoCierre', 'cargoCierre')
      .leftJoinAndSelect('cargoCierre.organismo', 'organismoCierre')
      .leftJoinAndSelect('hojaRuta.usuarioReapertura', 'usuarioReapertura')
      .leftJoinAndSelect('usuarioReapertura.persona', 'personaReapertura')
      .leftJoinAndSelect('hojaRuta.cargoReapertura', 'cargoReapertura')
      .leftJoinAndSelect('cargoReapertura.organismo', 'organismoReapertura')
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
        'hojaRuta.paramSolicitante',
        'paramSolicitante',
        'paramSolicitante.grupo = :grupoS',
        { grupoS: GrupoParam.SOLICITANTE }
      )
      .leftJoinAndSelect(
        'hojaRuta.agrupacionHRFinalizadaList',
        'agrupacionHRFinalizadaList',
        'agrupacionHRFinalizadaList.idHojaRutaFinalizada = hojaRuta.id'
      )
      .leftJoinAndSelect(
        'agrupacionHRFinalizadaList.hojaRuta',
        'hojaRutaEnLaQueSeAgrupo',
        'agrupacionHRFinalizadaList.idHojaRutaFinalizada = hojaRuta.id'
      )
      .leftJoinAndSelect(
        'hojaRutaEnLaQueSeAgrupo.cite',
        'citeHojaRutaEnLaQueSeAgrupo',
        'citeHojaRutaEnLaQueSeAgrupo.id IS NOT NULL AND citeHojaRutaEnLaQueSeAgrupo.id = hojaRutaEnLaQueSeAgrupo.idCite'
      )
      .leftJoin(
        'hojaRuta.hojaRutaDocList',
        'hojaRutaDocList',
        'hojaRutaDocList.idHojaRuta = hojaRuta.id'
      )
      .leftJoin(
        'hojaRutaDocList.documento',
        'documentos',
        'documentos.estado != :estadoDocEliminado AND documentos.id = hojaRutaDocList.idDocumento',
        {
          estadoDocEliminado: EstadoDocumento.ELIMINADO,
        }
      )
      .select([
        'participantes.id',
        'participantes.bandeja',
        'participantes.fechaModificacion',
        'participantes.idUsuario',
        'participantes.tipoParticipante',
        'participantes.idTipoParticipante',
        'participantes.tareasHojaRuta',
        'participantes.participeEnHojaRuta',
        'participantes.estaConmigo',
        'participantes.derivadoA',
        'participantes.derivadoPor',
        'participantes.estado',
        'participantes.documentosEnLosQueParticipe',
        'participantes.derivacionAutomaticaConfigurada',
        'tipoCargoParticipante.id',
        'tipoCargoParticipante.nombre',
        'etiquetaParticipanteHRList.id',
        'etiquetaParticipanteHRList.idEtiqueta',
        'hojaRuta.id',
        'hojaRuta.asunto',
        'hojaRuta.solicitante',
        'hojaRuta.fechaSolicitud',
        'hojaRuta.fechaCierre',
        'hojaRuta.fechaCreacion',
        'hojaRuta.fechaModificacion',
        'hojaRuta.estado',
        'hojaRuta.motivoCierre',
        'hojaRuta.motivoReapertura',
        'hojaRuta.fechaReapertura',
        'hojaRuta.origen',
        'hojaRuta.datosOrigen',
        'hojaRuta.estaCon',
        'hojaRuta.datosSolicitante',
        'hojaRuta.cantidadUsuariosCompartidos',
        'hojaRutaPadre.id',
        'participantesHR.id',
        'participantesHR.idUsuario',
        'citeHojaRutaPadre.id',
        'citeHojaRutaPadre.cite',
        'paramSolicitante.codigo',
        'paramSolicitante.nombre',
        'citeHR.id',
        'citeHR.cite',
        'citeHR.copia',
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
        'agrupacionHRFinalizadaList.id',
        'agrupacionHRFinalizadaList.fechaCreacion',
        'hojaRutaEnLaQueSeAgrupo.id',
        'citeHojaRutaEnLaQueSeAgrupo.id',
        'citeHojaRutaEnLaQueSeAgrupo.cite',
        'hojaRutaDocList.id',
        'hojaRutaDocList.estado',
        'documentos.id',
        'documentos.estado',
        'documentos.idUsuarioPropietario',
      ])

    if (participante.tipo === ParamTipoParticipanteHR.USUARIO) {
      query
        .leftJoinAndSelect(
          'hojaRuta.respuestaSolicitud',
          'respuestaSolicitudList',
          'respuestaSolicitudList.idHojaRuta = hojaRuta.id'
        )
        .addSelect([
          'respuestaSolicitudList.id',
          'respuestaSolicitudList.idDocumento',
        ])
      query.where(
        `(
          participantes.tipoParticipante = '${ParamTipoParticipanteHR.USUARIO}' AND
          participantes.idTipoParticipante IN (:...idUsuario) AND
          (participantes.idUsuario IS NULL OR participantes.idUsuario = :usuarioAuditoria)
        )`,
        {
          idUsuario: participante.datosParticipante.map((item) => item.idTipo),
          usuarioAuditoria,
        }
      )
    }

    if (participante.tipo === ParamTipoParticipanteHR.CARGO) {
      query.where(
        `(
          participantes.tipoParticipante = '${ParamTipoParticipanteHR.CARGO}' AND
          participantes.idTipoParticipante IN (:...idCargo) AND
          (participantes.idUsuario IS NULL OR participantes.idUsuario = :idUsuario)
        )`,
        {
          idCargo:
            idsCargos.length === 0
              ? participante.datosParticipante.map((item) => item.idTipo)
              : idsCargos,
          idUsuario: usuarioAuditoria,
        }
      )
    }

    if (participante.tipo === ParamTipoParticipanteHR.VENTANILLA) {
      query.where(
        `(
          participantes.tipoParticipante = '${ParamTipoParticipanteHR.VENTANILLA}' AND
          participantes.idTipoParticipante IN (:...idVentanilla) AND
          (participantes.idUsuario IS NULL OR participantes.idUsuario = :idUsuario)
        )`,
        {
          idVentanilla: participante.datosParticipante.map(
            (item) => item.idTipo
          ),
          idUsuario: usuarioAuditoria,
        }
      )
    }

    if (participante.tipo === ParamTipoParticipanteHR.GESTOR_CORRESPONDENCIA) {
      query.where(
        `(
          participantes.tipoParticipante = '${ParamTipoParticipanteHR.GESTOR_CORRESPONDENCIA}' AND
          participantes.idTipoParticipante IN (:...idGestorCorrespondencia) AND
          (participantes.idUsuario IS NULL OR participantes.idUsuario = :idUsuario)
        )`,
        {
          idGestorCorrespondencia: participante.datosParticipante.map(
            (item) => item.idTipo
          ),
          idUsuario: usuarioAuditoria,
        }
      )
    }

    if (participante.tipo === ParamTipoParticipanteHR.ENTIDAD) {
      query.where(
        `(
          participantes.tipoParticipante = '${ParamTipoParticipanteHR.ENTIDAD}' AND
          participantes.idTipoParticipante IN (:...idEntidad) AND
          (participantes.idUsuario IS NULL OR participantes.idUsuario = :idUsuario)
        )`,
        {
          idEntidad: participante.datosParticipante.map((item) => item.idTipo),
          idUsuario: usuarioAuditoria,
        }
      )
    }

    if (paginacionQueryDto.bandeja) {
      query.andWhere('participantes.bandeja = :bandeja', {
        bandeja: paginacionQueryDto.bandeja,
      })
    }

    if (filtro) {
      this.whereUnaccentMultiple(query, [
        { campo: 'hojaRuta.asunto', alias: 'asunto', filtro },
        { campo: 'hojaRuta.estado', alias: 'estado', filtro },
        { campo: 'paramSolicitante.nombre', alias: 'paramSolicitante', filtro },
      ])
    }

    if (estadosHojaRuta) {
      query.andWhere(`hojaRuta.estado IN (:...estadosHojaRuta)`, {
        estadosHojaRuta,
      })
    }

    if (asunto) {
      this.whereUnaccent(query, 'hojaRuta.asunto', asunto, 'asuntoHR')
    }
    if (hojaRuta && hojaRuta !== MENSAJE_HOJA_RUTA_SIN_CITE) {
      query.andWhere('(citeHR.id IS NOT NULL AND citeHR.cite ilike :cite)', {
        cite: `%${hojaRuta}%`,
      })
    }
    if (hojaRuta && hojaRuta === MENSAJE_HOJA_RUTA_SIN_CITE) {
      query.andWhere('hojaRuta.idCite IS NULL')
    }

    if (idHojaRuta) {
      query.andWhere('hojaRuta.id = :idHojaRuta', { idHojaRuta })
    }

    query.andWhere('participantes.estado = :estado', {
      estado: EstadoParticipanteHojaRuta.ACTIVO,
    })

    //FILTRO TAREAS HOJA DE RUTA
    if (accionRealizadaList && accionRealizadaList.length > 0) {
      query.andWhere(
        "participantes.tareasHojaRuta ->> 'ultimaTareaCompletada' IN (:...accionRealizadaList)",
        { accionRealizadaList: accionRealizadaList }
      )
    }

    if (tarea) {
      this.filtroSinAcentoJsonbSimple(
        query,
        'participantes.tareasHojaRuta',
        'tarea',
        tarea,
        'tareaFiltro'
      )
    }

    if (tareaUsuario) {
      const subCampos = ['nombrePersona', 'nombreParticipante']
      this.filtroSinAcentoJsonbConObjetoMultiple(
        query,
        'participantes.tareasHojaRuta',
        'usuario',
        subCampos,
        tareaUsuario,
        'nombrePersonaAlias'
      )
    }

    if (fechaIniTarea) {
      this.filtroPorFechaAsignacionJsonb(
        query,
        'participantes.tareasHojaRuta',
        'usuario',
        'fechaAsignacion',
        fechaIniTarea,
        'fechaIniDerivadoPorAlias',
        'mayorIgual'
      )
    }

    if (fechaFinTarea) {
      this.filtroPorFechaAsignacionJsonb(
        query,
        'participantes.tareasHojaRuta',
        'usuario',
        'fechaAsignacion',
        fechaFinTarea,
        'fechaFinDerivadoPorAlias',
        'menorIgual'
      )
    }

    //FILTRO DERIVADO POR
    if (derivadoPor) {
      this.whereUnaccentMultiple(query, [
        {
          campo:
            "participantes.derivadoPor -> 'participante' ->> 'nombrePersona'",
          alias: 'nombre',
          filtro: derivadoPor,
        },
        {
          campo: "participantes.derivadoPor -> 'participante' ->> 'titulo'",
          alias: 'titulo',
          filtro: derivadoPor,
        },
      ])
    }

    if (proveidoPor) {
      this.whereUnaccent(
        query,
        "participantes.derivadoPor ->> 'proveido'",
        proveidoPor,
        'proveidoPor'
      )
    }

    if (fechaIniDerivadoPor) {
      this.filtroPorFechaEnCampo({
        query,
        ruta: "participantes.derivadoPor ->> 'fechaDerivacion'",
        fechaComparacion: fechaIniDerivadoPor,
        alias: 'fechaMayorDerivacion',
        operador: 'mayorIgual',
      })
    }

    if (fechaFinDerivadoPor) {
      this.filtroPorFechaEnCampo({
        query,
        ruta: "participantes.derivadoPor ->> 'fechaDerivacion'",
        fechaComparacion: fechaFinDerivadoPor,
        alias: 'fechaMenorDerivacion',
        operador: 'menorIgual',
      })
    }

    //FILTRO  CERRADO POR

    if (fechaIniCerradoPor) {
      this.filtroPorFechaEnCampo({
        query,
        ruta: 'hojaRuta.fechaCierre',
        fechaComparacion: fechaIniCerradoPor,
        alias: 'fechaMayorCerrado',
        operador: 'mayorIgual',
      })
    }

    if (fechaFinCerradoPor) {
      this.filtroPorFechaEnCampo({
        query,
        ruta: 'hojaRuta.fechaCierre',
        fechaComparacion: fechaFinCerradoPor,
        alias: 'fechaMenorCerrado',
        operador: 'menorIgual',
      })
    }

    //FILTRO DERIVADO A
    if (derivadoA) {
      this.whereUnaccentMultiple(query, [
        {
          campo:
            "participantes.derivadoA -> 'participante' ->> 'nombrePersona'",
          alias: 'nombreDerivadoA',
          filtro: derivadoA,
        },
        {
          campo: "participantes.derivadoA -> 'participante' ->> 'titulo'",
          alias: 'tituloDerivadoA',
          filtro: derivadoA,
        },
      ])
    }

    if (proveidoA) {
      this.whereUnaccent(
        query,
        "participantes.derivadoA ->> 'proveido'",
        proveidoA,
        'proveidoA'
      )
    }

    if (fechaIniDerivadoA) {
      this.filtroPorFechaEnCampo({
        query,
        ruta: "participantes.derivadoA ->> 'fechaDerivacion'",
        fechaComparacion: fechaIniDerivadoA,
        alias: 'fechaMayorDerivacionA',
        operador: 'mayorIgual',
      })
    }

    if (fechaFinDerivadoA) {
      this.filtroPorFechaEnCampo({
        query,
        ruta: "participantes.derivadoA ->> 'fechaDerivacion'",
        fechaComparacion: fechaFinDerivadoA,
        alias: 'fechaMenorDerivacionA',
        operador: 'menorIgual',
      })
    }

    //filtro ventanilla fisica
    if (tipoRemitenteLista && tipoRemitenteLista.length > 0) {
      query.andWhere(
        new Brackets((qb) => {
          qb.orWhere(
            "hojaRuta.datosSolicitante ->> 'solicitante' IN (:...tipoRemitenteLista)",
            {
              tipoRemitenteLista: tipoRemitenteLista,
            }
          )
        })
      )
    }
    if (ventanillaLista && ventanillaLista.length > 0) {
      query.andWhere(
        'hojaRuta.idUsuarioOrigen IN (:...ventanillaLista) AND hojaRuta.origen = :origenVentanilla',
        {
          ventanillaLista: ventanillaLista,
          origenVentanilla: OrigenHojaRuta.EXTERNO_FISICO,
        }
      )
    }
    if (remitente) {
      this.whereUnaccentMultiple(query, [
        {
          campo: "hojaRuta.datosSolicitante ->> 'nombrePersona'",
          alias: 'nombreSolicitante',
          filtro: remitente,
        },
        {
          campo: "hojaRuta.datosSolicitante ->> 'titulo'",
          alias: 'tituloSolicitante',
          filtro: remitente,
        },
      ])
    }
    if (fechaIniRecepcionado) {
      this.filtroPorFechaEnCampo({
        query,
        ruta: 'hojaRuta.fechaCreacion',
        fechaComparacion: fechaIniRecepcionado,
        alias: 'fechaCreacionIni',
        operador: 'mayorIgual',
      })
    }
    if (fechaFinRecepcionado) {
      this.filtroPorFechaEnCampo({
        query,
        ruta: 'hojaRuta.fechaCreacion',
        fechaComparacion: fechaFinRecepcionado,
        alias: 'fechaCreacionFin',
        operador: 'menorIgual',
      })
    }

    //fecha solicitud
    if (fechaIniSolicitud) {
      this.filtroPorFechaEnCampo({
        query,
        ruta: 'hojaRuta.fechaSolicitud',
        fechaComparacion: fechaIniSolicitud,
        alias: 'fechaMayorDerivacion',
        operador: 'mayorIgual',
      })
    }

    if (fechaFinSolicitud) {
      this.filtroPorFechaEnCampo({
        query,
        ruta: 'hojaRuta.fechaSolicitud',
        fechaComparacion: fechaFinSolicitud,
        alias: 'fechaMenorDerivacion',
        operador: 'menorIgual',
      })
    }

    if (etiqueta && etiqueta.length > 0) {
      query.andWhere((qb) => {
        const subQuery = qb
          .subQuery()
          .from(EtiquetaParticipanteHR, 'etiquetaPartHR')
          .select('etiquetaPartHR.idParticipanteHR')
          .where('etiquetaPartHR.idEtiqueta IN (:...etiqueta)', { etiqueta })
          .getQuery()
        return 'participantes.id IN ' + subQuery
      })
    }

    if (compartido) {
      query.andWhere(
        `hojaRuta.cantidadUsuariosCompartidos ${compartido === Compartido.SI ? '>' : '='} 0`
      )
    }

    query.take(limite).skip(saltar)

    switch (orden) {
      case 'estado':
        query.addOrderBy('hojaRuta.estado', sentido)
        break
      case 'asunto':
        query.addOrderBy('hojaRuta.asunto', sentido)
        break
      case 'cite':
        query.addOrderBy('citeHR.cite', sentido)
        break
      case 'fechaCreacion':
        query.addOrderBy('hojaRuta.fechaCreacion', sentido)
        break
      case 'fechaSolicitud':
        query.addOrderBy('hojaRuta.fechaSolicitud', sentido)
        break
      case 'fechaAtencion':
        query.addOrderBy('hojaRuta.fechaCierre', sentido)
        break
      default:
        query.addOrderBy('participantes.fechaModificacion', 'DESC')
    }

    return await query.getManyAndCount()
  }

  async obtenerTotalSolicitudesAnuladas(
    fechaAnulacion: Date,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const repo = this.dbObtenerRepo(transaction)

    const query = repo
      .createQueryBuilder('participantes')
      .innerJoinAndSelect('participantes.hojaRuta', 'hojaRuta')
      .where('hojaRuta.estado = :estadoHR', {
        estadoHR: EstadoHojaRuta.ANULADO,
      })
      .andWhere('CAST(hojaRuta.fechaAnulacion AS DATE) = :fechaAnulacion', {
        fechaAnulacion: dayjs(fechaAnulacion),
      })
      .andWhere('hojaRuta.idUsuarioAnulacion = :usuarioAuditoria', {
        usuarioAuditoria,
      })

    return await query.getCount()
  }

  async buscarParticipantePorHojaRuta(
    idHojaRuta: string,
    participante: {
      tipo: ParamTipoParticipanteHR
      ids: string[]
      idUsuario: string | null
    },
    transaction?: EntityManager
  ) {
    const repo = this.dbObtenerRepo(transaction)

    const query = repo
      .createQueryBuilder('participantes')
      .innerJoinAndSelect(
        'participantes.hojaRuta',
        'hojaRuta',
        'hojaRuta.estado != :estadoEliminado',
        {
          estadoEliminado: EstadoHojaRuta.ELIMINADO,
        }
      )
      .leftJoin(
        'hojaRuta.agrupacionHRFinalizadaList',
        'agrupacionHRFinalizadaList',
        'agrupacionHRFinalizadaList.idHojaRutaFinalizada = hojaRuta.id'
      )
      .leftJoin(
        'hojaRuta.hojaRutaDocList',
        'hojaRutaDocList',
        'hojaRutaDocList.idHojaRuta = hojaRuta.id'
      )
      .leftJoin(
        'hojaRutaDocList.documento',
        'documentos',
        'documentos.estado != :estadoDocEliminado AND documentos.id = hojaRutaDocList.idDocumento',
        {
          estadoDocEliminado: EstadoDocumento.ELIMINADO,
        }
      )
      .select([
        'participantes.id',
        'participantes.tipoParticipante',
        'participantes.idTipoParticipante',
        'participantes.estaConmigo',
        'participantes.bandeja',
        'participantes.idHojaRuta',
        'participantes.tareasHojaRuta',
        'participantes.derivadoPor',
        'participantes.derivadoA',
        'participantes.participeEnHojaRuta',
        'participantes.documentosEnLosQueParticipe',
        'participantes.idUsuario',
        'participantes.estado',
        'participantes.derivacionAutomaticaConfigurada',
        'hojaRuta',
        'hojaRutaDocList.estado',
        'hojaRutaDocList.id',
        'hojaRutaDocList.idHojaRuta',
        'hojaRutaDocList.idDocumento',
        'documentos.id',
        'documentos.estado',
        'documentos.resumen',
        'documentos.idCite',
        'documentos.idUsuarioPropietario',
        'agrupacionHRFinalizadaList.id',
        'agrupacionHRFinalizadaList.idHojaRutaFinalizada',
        'agrupacionHRFinalizadaList.idHojaRuta',
      ])
      .where('participantes.idHojaRuta = :idHojaRuta', { idHojaRuta })
      .andWhere('participantes.tipoParticipante = :tipoParticipante', {
        tipoParticipante: participante.tipo,
      })
      .andWhere(
        'participantes.idTipoParticipante IN (:...idTipoParticipante)',
        { idTipoParticipante: participante.ids }
      )

    if (participante.idUsuario) {
      query.andWhere(
        `(
          (participantes.tipoParticipante = :tipoParticipanteVentanilla) OR
          (participantes.tipoParticipante = :tipoParticipanteGestor) OR
          (participantes.idUsuario = :idUsuario)
        )`,
        {
          tipoParticipanteVentanilla: ParamTipoParticipanteHR.VENTANILLA,
          tipoParticipanteGestor:
            ParamTipoParticipanteHR.GESTOR_CORRESPONDENCIA,
          idUsuario: participante.idUsuario,
        }
      )
    }

    return await query.getOne()
  }

  async buscarParticipantePorHojaRutaSimple(
    idHojaRuta: string,
    participante: {
      tipo: ParamTipoParticipanteHR
      ids: string[]
      idUsuario: string | null
    },
    transaction?: EntityManager
  ) {
    const repo = this.dbObtenerRepo(transaction)

    const query = repo
      .createQueryBuilder('participantes')
      .innerJoinAndSelect(
        'participantes.hojaRuta',
        'hojaRuta',
        'hojaRuta.estado != :estadoEliminado',
        {
          estadoEliminado: EstadoHojaRuta.ELIMINADO,
        }
      )
      .select([
        'participantes.id',
        'participantes.tipoParticipante',
        'participantes.idTipoParticipante',
        'participantes.estaConmigo',
        'participantes.bandeja',
        'participantes.idHojaRuta',
        'participantes.tareasHojaRuta',
        'participantes.derivadoPor',
        'participantes.derivadoA',
        'participantes.participeEnHojaRuta',
        'participantes.documentosEnLosQueParticipe',
        'participantes.idUsuario',
        'participantes.estado',
        'participantes.derivacionAutomaticaConfigurada',
        'hojaRuta',
      ])
      .where('participantes.idHojaRuta = :idHojaRuta', { idHojaRuta })
      .andWhere('participantes.tipoParticipante = :tipoParticipante', {
        tipoParticipante: participante.tipo,
      })
      .andWhere(
        'participantes.idTipoParticipante IN (:...idTipoParticipante)',
        { idTipoParticipante: participante.ids }
      )

    if (participante.idUsuario) {
      query.andWhere('participantes.idUsuario = :idUsuario', {
        idUsuario: participante.idUsuario,
      })
    }

    return await query.getOne()
  }

  async participanteQueTieneHojaRuta(
    idHojaRuta: string,
    transaction?: EntityManager
  ) {
    const repo = this.dbObtenerRepo(transaction)

    return await repo
      .createQueryBuilder('participantes')
      .leftJoinAndSelect('participantes.usuario', 'usuario')
      .leftJoinAndSelect('usuario.persona', 'persona')
      .leftJoinAndMapOne(
        'participantes.participanteTipoVentanilla',
        Ventanilla,
        'ventanilla',
        'ventanilla.id = participantes.idTipoParticipante AND participantes.tipoParticipante = :tipoVentanilla',
        { tipoVentanilla: ParamTipoParticipanteHR.VENTANILLA }
      )
      .leftJoinAndMapOne(
        'participantes.participanteTipoUsuario',
        Usuario,
        'tipoUsuario',
        'tipoUsuario.id = participantes.idTipoParticipante AND participantes.tipoParticipante = :tipoUsuario',
        { tipoUsuario: ParamTipoParticipanteHR.USUARIO }
      )
      .leftJoinAndSelect('tipoUsuario.persona', 'personaTipoUsuario')
      .leftJoinAndMapOne(
        'participantes.participanteTipoEntidad',
        Entidad,
        'tipoEntidad',
        'tipoEntidad.id = participantes.idTipoParticipante AND participantes.tipoParticipante = :tipoEntidad',
        { tipoEntidad: ParamTipoParticipanteHR.ENTIDAD }
      )
      .leftJoinAndMapOne(
        'participantes.participanteTipoCargo',
        Cargo,
        'tipoCargo',
        'tipoCargo.id = participantes.idTipoParticipante AND participantes.tipoParticipante = :tipoCargo',
        { tipoCargo: ParamTipoParticipanteHR.CARGO }
      )
      .leftJoinAndMapOne(
        'participantes.participanteTipoGestorCorrespondencia',
        GestorCorrespondencia,
        'tipoGestorCorrespondencia',
        'tipoGestorCorrespondencia.id = participantes.idTipoParticipante AND participantes.tipoParticipante = :tipoGestorCorrespondencia',
        {
          tipoGestorCorrespondencia:
            ParamTipoParticipanteHR.GESTOR_CORRESPONDENCIA,
        }
      )
      .where('participantes.idHojaRuta = :idHojaRuta', { idHojaRuta })
      .andWhere('participantes.estaConmigo = true')
      .andWhere('participantes.estado = :estado', {
        estado: EstadoParticipanteHojaRuta.ACTIVO,
      })
      .select([
        'participantes.id',
        'participantes.tipoParticipante',
        'participantes.idTipoParticipante',
        'participantes.idUsuario',
        'participantes.participanteInterino',
        'participantes.documentosEnLosQueParticipe',
        'participantes.estaConmigo',
        'participantes.derivacionAutomaticaConfigurada',
        'ventanilla.id',
        'ventanilla.nombre',
        'tipoUsuario.id',
        'tipoUsuario.usuario',
        'tipoCargo.id',
        'tipoCargo.nombre',
        'tipoEntidad.id',
        'tipoEntidad.nombre',
        'tipoGestorCorrespondencia.id',
        'tipoGestorCorrespondencia.nombre',
        'personaTipoUsuario.nombres',
        'personaTipoUsuario.primerApellido',
        'personaTipoUsuario.segundoApellido',
        'usuario.id',
        'persona.id',
        'persona.nombres',
        'persona.primerApellido',
        'persona.segundoApellido',
        'persona.fotoPerfil',
        'persona.genero',
      ])
      .getOne()
  }

  async actualizarParticipante(
    id: string,
    datos: Partial<ParticipanteHojaRuta>,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosGuardar = new ParticipanteHojaRuta({
      ...datos,
      usuarioModificacion: usuarioAuditoria,
    })
    return await this.dbActualizarRegistro({ id }, datosGuardar, transaction)
  }

  async actualizarParticipantesHojaRuta(
    idHojaRuta: string,
    datos: Partial<ParticipanteHojaRuta>,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosGuardar = new ParticipanteHojaRuta({
      ...datos,
      usuarioModificacion: usuarioAuditoria,
    })
    return await this.dbActualizarRegistro(
      { idHojaRuta },
      datosGuardar,
      transaction
    )
  }

  async actualizarBandejaParticipante(
    datos: {
      bandeja: ParamBandeja
      estaConmigo: boolean
      tareasHojaRuta: TareasHojaRutaType
      participeEnHojaRuta?: boolean
      estado?: EstadoParticipanteHojaRuta
      documentosEnLosQueParticipe?: string[]
      derivacionAutomaticaConfigurada: boolean
    },
    idParticipanteHojaRuta: string,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosGuardar = new ParticipanteHojaRuta({
      bandeja: datos.bandeja,
      estaConmigo: datos.estaConmigo,
      tareasHojaRuta: datos.tareasHojaRuta,
      estado: datos.estado,
      ...(datos.participeEnHojaRuta && {
        participeEnHojaRuta: datos.participeEnHojaRuta,
      }),
      ...(datos.documentosEnLosQueParticipe && {
        documentosEnLosQueParticipe: datos.documentosEnLosQueParticipe,
      }),
      derivacionAutomaticaConfigurada: datos.derivacionAutomaticaConfigurada,
      usuarioModificacion: usuarioAuditoria,
    })

    return await this.dbActualizarRegistro(
      {
        id: idParticipanteHojaRuta,
      },
      datosGuardar,
      transaction
    )
  }

  async obtenerCorrespondenciaAtendidaPorIdTipoParticipante(
    idTipoParticipantes: string[],
    tipoParticipante: ParamTipoParticipanteHR,
    idUsuario: string
  ) {
    const repo = this.dbObtenerRepo()
    const query = repo
      .createQueryBuilder('participantes')
      .innerJoinAndSelect(
        'participantes.hojaRuta',
        'hojaRuta',
        'hojaRuta.estado != :estadoEliminado',
        {
          estadoEliminado: EstadoHojaRuta.ELIMINADO,
        }
      )
      .where(
        'participantes.idTipoParticipante IN (:...idTipoParticipante) AND participantes.tipoParticipante = :tipoParticipante',
        {
          idTipoParticipante: idTipoParticipantes,
          tipoParticipante,
        }
      )
      .andWhere('participantes.bandeja IN (:...bandeja)', {
        bandeja: [
          ParamBandeja.HOJAS_RUTA_ATENDIDAS,
          ParamBandeja.HOJAS_RUTA_ARCHIVADAS,
        ],
      })
      .andWhere('participantes.estado = :estado', {
        estado: EstadoParticipanteHojaRuta.ACTIVO,
      })
      .andWhere(
        '(participantes.idUsuario = :idUsuario OR participantes.idUsuario IS NULL)',
        {
          idUsuario: idUsuario,
        }
      )

    return await query.getCount()
  }

  async obtenerPendientesPorIdTipoParticipante(
    idTipoParticipantes: string[],
    tipoParticipante: ParamTipoParticipanteHR,
    idUsuario: string
  ) {
    const repo = this.dbObtenerRepo()
    const query = repo
      .createQueryBuilder('participantes')
      .innerJoinAndSelect(
        'participantes.hojaRuta',
        'hojaRuta',
        'hojaRuta.estado != :estadoEliminado',
        {
          estadoEliminado: EstadoHojaRuta.ELIMINADO,
        }
      )
      .where(
        'participantes.idTipoParticipante IN (:...idTipoParticipante) AND participantes.tipoParticipante = :tipoParticipante',
        {
          idTipoParticipante: idTipoParticipantes,
          tipoParticipante,
        }
      )
      .andWhere('participantes.bandeja = :bandeja', {
        bandeja: ParamBandeja.HOJAS_RUTA_PENDIENTES,
      })
      .andWhere('participantes.estado = :estado', {
        estado: EstadoParticipanteHojaRuta.ACTIVO,
      })
      .andWhere('hojaRuta.estado IN (:...estadoHR)', {
        estadoHR: [
          EstadoHojaRuta.NUEVO,
          EstadoHojaRuta.CREADO,
          EstadoHojaRuta.EN_PROCESO,
        ],
      })
      .andWhere(
        '(participantes.idUsuario = :idUsuario OR participantes.idUsuario IS NULL)',
        {
          idUsuario: idUsuario,
        }
      )

    return await query.getCount()
  }

  async buscarEtiquetasPorParticipante(
    consulta: {
      idHojaRuta: string
      idParticipanteHR: string
    },
    transaction?: EntityManager
  ) {
    const query = this.dbObtenerRepo(transaction)
      .createQueryBuilder('participanteHR')
      .innerJoinAndSelect(
        'participanteHR.etiquetaParticipanteHRList',
        'etiquetaParticipanteHRList'
      )
      .select([
        'participanteHR.id',
        'etiquetaParticipanteHRList.id',
        'etiquetaParticipanteHRList.idEtiqueta',
      ])
      .where('participanteHR.id = :idParticipanteHR', {
        idParticipanteHR: consulta.idParticipanteHR,
      })
    return await query.getOne()
  }
}
