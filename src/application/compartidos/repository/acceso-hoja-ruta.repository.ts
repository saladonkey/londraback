import { Injectable } from '@nestjs/common'
import { BaseRepository } from '../../../common/base'
import { DataSource, EntityManager, FindOptionsWhere } from 'typeorm'
import { AccesoHojaRuta } from '../entity'
import { EstadoAccesoHojaRuta } from '../constant'
import { Usuario } from '../../../core/usuario/entity/usuario.entity'
import { CargoEstado, UsuarioCargoEstado } from '../../admin/cargos/constant'
import {
  HojaRuta,
  ParticipanteHojaRuta,
} from '../../correspondencia/hojas-ruta/entity'
import {
  EstadoHojaRuta,
  EstadoParticipanteHojaRuta,
} from '../../correspondencia/hojas-ruta/constant'
import { Cargo } from '../../admin/cargos/entity'
import {
  GrupoParam,
  ParamTipoParticipanteHR,
} from '../../../common/constants/parametro.enum'
import { Ventanilla } from '../../admin/ventanillas/entity'
import { Entidad } from '../../admin/entidades/entity'
import { GestorCorrespondencia } from '../../admin/gestores-correspondencia/entity'
import { FiltroBandejaCompartidosConmigoDto } from '../dto'
import dayjs from 'dayjs'

@Injectable()
export class AccesoHojaRutaRepository extends BaseRepository<AccesoHojaRuta> {
  constructor(protected dataSource: DataSource) {
    super(dataSource, AccesoHojaRuta)
  }

  async listarHojasRutaCompartidasConmigo(
    filtro: FiltroBandejaCompartidosConmigoDto,
    usuarioAuditoria: string
  ) {
    const {
      citeHR,
      asuntoHR,
      estadoHRLista,
      fechaIni,
      fechaFin,
      compartidoPorLista,
    } = filtro

    const query = this.dataSource
      .getRepository(HojaRuta)
      .createQueryBuilder('hojaRuta')
      .innerJoinAndSelect('hojaRuta.cite', 'cite')
      .innerJoinAndSelect(
        'hojaRuta.accesoHojaRutaList',
        'accesoHojaRutaList',
        `(
          accesoHojaRutaList.idUsuario = :idUsuario AND
          accesoHojaRutaList.compartidoPorOtroUsuario AND
          accesoHojaRutaList.estado = :estadoAccesoHR
        )`,
        {
          idUsuario: usuarioAuditoria,
          estadoAccesoHR: EstadoAccesoHojaRuta.ACTIVO,
        }
      )
      .innerJoinAndMapOne(
        'accesoHojaRutaList.usuarioCreacion',
        Usuario,
        'usuarioCreacionInfo',
        'usuarioCreacionInfo.id = accesoHojaRutaList.usuarioCreacion'
      )
      .innerJoinAndSelect('usuarioCreacionInfo.persona', 'persona')
      .innerJoinAndSelect(
        'usuarioCreacionInfo.usuarioCargo',
        'usuarioCargo',
        'usuarioCargo.estado IN (:...estadoUsuarioCargo)',
        {
          estadoUsuarioCargo: [
            UsuarioCargoEstado.ACTIVO,
            UsuarioCargoEstado.AUSENTE,
          ],
        }
      )
      .innerJoinAndSelect(
        'usuarioCargo.cargo',
        'cargo',
        'cargo.estado = :estadoCargo',
        { estadoCargo: CargoEstado.ACTIVO }
      )
      .select([
        'hojaRuta.id',
        'hojaRuta.asunto',
        'hojaRuta.estado',
        'hojaRuta.fechaCreacion',
        'hojaRuta.fechaModificacion',
        'cite.id',
        'cite.cite',
        'accesoHojaRutaList.id',
        'accesoHojaRutaList.usuarioCreacion',
        'usuarioCreacionInfo.id',
        'persona.id',
        'persona.nombres',
        'persona.primerApellido',
        'persona.segundoApellido',
        'persona.fotoPerfil',
        'persona.genero',
        'usuarioCargo.id',
        'usuarioCargo.tipoAsignacion',
        'cargo.id',
        'cargo.nombre',
      ])
      .where('hojaRuta.estado IN (:...estado)', {
        estado: [
          EstadoHojaRuta.EN_PROCESO,
          EstadoHojaRuta.CERRADO,
          EstadoHojaRuta.CREADO,
        ],
      })
      .orderBy('hojaRuta.fechaModificacion', 'DESC')

    if (citeHR) {
      query.andWhere(`cite.cite ILIKE :cite`, {
        cite: `%${citeHR}%`,
      })
    }

    if (asuntoHR) {
      this.whereUnaccent(query, 'hojaRuta.asunto ', asuntoHR, 'asunto')
    }

    if (compartidoPorLista) {
      query.andWhere('usuarioCreacionInfo.id IN (:...usuarioLista)', {
        usuarioLista: compartidoPorLista,
      })
    }

    if (estadoHRLista) {
      query.andWhere('hojaRuta.estado IN (:...estadoLista)', {
        estadoLista: estadoHRLista,
      })
    }

    if (fechaIni) {
      const fechaIniFormateada = dayjs(fechaIni).format('YYYY-MM-DD')

      if (fechaFin) {
        const fechaFinFormateada = dayjs(fechaFin).format('YYYY-MM-DD')
        query.andWhere(
          'DATE(hojaRuta.fechaCreacion) BETWEEN :fechaIni AND :fechaFin',
          {
            fechaIni: fechaIniFormateada,
            fechaFin: fechaFinFormateada,
          }
        )
      } else {
        query.andWhere('DATE(hojaRuta.fechaCreacion) = :fechaIni', {
          fechaIni: fechaIniFormateada,
        })
      }
    }

    return await query.getManyAndCount()
  }

  async buscarHojaRuta(idHojaRuta: string) {
    const query = this.dataSource
      .getRepository(HojaRuta)
      .createQueryBuilder('hojaRuta')
      .innerJoinAndSelect(
        'hojaRuta.participantes',
        'participantes',
        'participantes.idHojaRuta = hojaRuta.id AND participantes.estado = :estadoParticipanteActivo',
        {
          estadoParticipanteActivo: EstadoParticipanteHojaRuta.ACTIVO,
        }
      )
      .innerJoinAndSelect(
        'participantes.paramTipoParticipanteHR',
        'paramTipoParticipanteHR',
        'paramTipoParticipanteHR.grupo = :grupo',
        { grupo: GrupoParam.TIPO_PARTICIPANTE_HR }
      )
      .leftJoinAndSelect('participantes.usuario', 'usuario')
      .leftJoinAndSelect('usuario.persona', 'persona')
      .leftJoinAndMapOne(
        'participantes.participanteTipoVentanilla',
        Ventanilla,
        'tipoVentanilla',
        'tipoVentanilla.id = participantes.idTipoParticipante AND participantes.tipoParticipante = :tipoVentanilla',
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
      .leftJoinAndSelect('tipoGestorCorrespondencia.regional', 'regional')
      .select([
        'hojaRuta.id',
        'hojaRuta.estado',
        'participantes.id',
        'participantes.idUsuario',
        'participantes.tipoParticipante',
        'paramTipoParticipanteHR.id',
        'paramTipoParticipanteHR.codigo',
        'paramTipoParticipanteHR.grupo',
        'paramTipoParticipanteHR.nombre',
        'usuario.id',
        'tipoVentanilla.id',
        'tipoVentanilla.nombre',
        'tipoVentanilla.direccion',
        'tipoUsuario.id',
        'tipoUsuario.usuario',
        'tipoCargo.id',
        'tipoCargo.nombre',
        'tipoEntidad.id',
        'tipoEntidad.nombre',
        'tipoEntidad.sigla',
        'tipoGestorCorrespondencia.id',
        'tipoGestorCorrespondencia.nombre',
        'persona.id',
        'persona.nombres',
        'persona.genero',
        'persona.fotoPerfil',
        'persona.primerApellido',
        'persona.segundoApellido',
        'personaTipoUsuario.id',
        'personaTipoUsuario.nroDocumento',
        'regional.nombre',
        'regional.id',
        'regional.sigla',
      ])
      .andWhere(`hojaRuta.id = :idHojaRuta`, {
        idHojaRuta,
      })
    return await query.getOne()
  }

  async buscarUsuariosCompartidos(idHojaRuta: string) {
    const query = this.dataSource
      .getRepository(Usuario)
      .createQueryBuilder('usuario')
      .innerJoinAndSelect(
        'usuario.accesoHojaRutaList',
        'accesoHojaRutaList',
        '(accesoHojaRutaList.estado = :estadoAccesoHR AND accesoHojaRutaList.idHojaRuta = :idHojaRuta)',
        { estadoAccesoHR: EstadoAccesoHojaRuta.ACTIVO, idHojaRuta }
      )
      .innerJoinAndSelect('usuario.persona', 'persona')
      .innerJoinAndMapOne(
        'accesoHojaRutaList.usuarioCreacion',
        Usuario,
        'usuarioAudit',
        'usuarioAudit.id = accesoHojaRutaList.usuarioCreacion'
      )
      .innerJoinAndSelect('usuarioAudit.persona', 'personaAudit')
      .innerJoinAndSelect('usuarioAudit.usuarioCargo', 'usuarioCargoAudit')
      .innerJoinAndSelect('usuarioCargoAudit.cargo', 'cargoAudit')
      .innerJoinAndSelect('usuario.usuarioCargo', 'usuarioCargo')
      .innerJoinAndSelect('usuarioCargo.cargo', 'cargo')
      .select([
        'usuario.id',
        'usuarioAudit.id',
        'usuarioCargoAudit.id',
        'cargoAudit.id',
        'cargoAudit.nombre',
        'personaAudit.id',
        'personaAudit.nombres',
        'personaAudit.primerApellido',
        'personaAudit.segundoApellido',
        'personaAudit.genero',
        'personaAudit.fotoPerfil',
        'usuarioCargo.id',
        'cargo.id',
        'cargo.nombre',
        'accesoHojaRutaList.id',
        'accesoHojaRutaList.fechaExpiracion',
        'accesoHojaRutaList.fechaCreacion',
        'persona.id',
        'persona.genero',
        'persona.nombres',
        'persona.primerApellido',
        'persona.segundoApellido',
        'persona.fotoPerfil',
      ])

    return await query.getMany()
  }

  async crearEnLote(
    datos: Array<{
      idHojaRuta: string
      idUsuario: string | null
      idOrganismo: string | null
      compartidoPorAdmin: boolean
      compartidoPorOtroUsuario: boolean
      porDerivacion: boolean
      fechaExpiracion: Date | null
    }>,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosGuardar: AccesoHojaRuta[] = datos.map((item) => {
      return new AccesoHojaRuta({
        idHojaRuta: item.idHojaRuta,
        idUsuario: item.idUsuario,
        idOrganismo: item.idOrganismo,
        compartidoPorAdmin: item.compartidoPorAdmin,
        compartidoPorOtroUsuario: item.compartidoPorOtroUsuario,
        porDerivacion: item.porDerivacion,
        fechaExpiracion: item.fechaExpiracion,
        usuarioCreacion: usuarioAuditoria,
      })
    })
    return await this.dbCrearRegistroEnLote(datosGuardar, transaction)
  }

  async cambiarFechaExpiracion(
    idHojaRuta: string,
    idUsuario: string,
    datos: {
      fechaExpiracion: Date | null
    },
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosGuardar = new AccesoHojaRuta({
      fechaExpiracion: datos.fechaExpiracion,
      usuarioModificacion: usuarioAuditoria,
    })
    return await this.dbActualizarRegistro(
      { idHojaRuta: idHojaRuta, idUsuario: idUsuario },
      datosGuardar,
      transaction
    )
  }

  async eliminar(
    idHojaRuta: string,
    idUsuario: string | null,
    transaction?: EntityManager
  ) {
    const criterioBusqueda: FindOptionsWhere<AccesoHojaRuta> = {
      idHojaRuta,
    }
    if (idUsuario) {
      criterioBusqueda.idUsuario = idUsuario
    }
    return await this.dbEliminarRegistro(criterioBusqueda, transaction)
  }

  async buscarHojaRutaCompartida(idHojaRuta: string, idUsuario: string) {
    const query = this.dataSource
      .getRepository(AccesoHojaRuta)
      .createQueryBuilder('accesoHojaRuta')
      .select([
        'accesoHojaRuta.id',
        'accesoHojaRuta.estado',
        'accesoHojaRuta.fechaExpiracion',
      ])
      .where('accesoHojaRuta.estado = :estado', {
        estado: EstadoAccesoHojaRuta.ACTIVO,
      })
      .andWhere('accesoHojaRuta.idHojaRuta = :idHojaRuta', { idHojaRuta })
      .andWhere('accesoHojaRuta.idUsuario = :idUsuario', { idUsuario })

    return await query.getOne()
  }

  /**
   * Buscar todos los participantes que formaron parte del flujo de derivación de una hoja de ruta
   * @param idHojaRuta
   * @param tiposParticipantes
   */
  async buscarTodosParticipantesHR(
    idHojaRuta: string,
    tiposParticipantes: ParamTipoParticipanteHR[]
  ) {
    const query = this.dataSource
      .getRepository(ParticipanteHojaRuta)
      .createQueryBuilder('participanteHojaRuta')
      .select([
        'participanteHojaRuta.id',
        'participanteHojaRuta.idUsuario',
        'participanteHojaRuta.tipoParticipante',
      ])
      .where('participanteHojaRuta.idHojaRuta = :idHojaRuta', {
        idHojaRuta,
      })
      .andWhere('participanteHojaRuta.estado = :estado', {
        estado: EstadoParticipanteHojaRuta.ACTIVO,
      })
      .andWhere(
        'participanteHojaRuta.tipoParticipante IN (:...tiposParticipantes)',
        {
          tiposParticipantes,
        }
      )
      .andWhere(
        'participanteHojaRuta.participeEnHojaRuta = :participeEnHojaRuta',
        {
          participeEnHojaRuta: true,
        }
      )

    return await query.getMany()
  }

  /**
   * Buscar todos los usuarios compartidos de una hoja de ruta
   * @param idHojaRuta
   */
  async buscarUsuariosCompartidosSimple(idHojaRuta: string) {
    const query = this.dataSource
      .getRepository(AccesoHojaRuta)
      .createQueryBuilder('accesoHojaRuta')
      .select(['accesoHojaRuta.id', 'accesoHojaRuta.idUsuario'])
      .where('accesoHojaRuta.estado = :estado', {
        estado: EstadoAccesoHojaRuta.ACTIVO,
      })
      .andWhere('accesoHojaRuta.idHojaRuta = :idHojaRuta', { idHojaRuta })
      .andWhere('accesoHojaRuta.idUsuario IS NOT NULL')

    return await query.getMany()
  }
}
