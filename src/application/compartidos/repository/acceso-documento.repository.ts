import { Injectable } from '@nestjs/common'
import { BaseRepository } from '../../../common/base'
import { DataSource, EntityManager, FindOptionsWhere } from 'typeorm'
import { AccesoDocumento } from '../entity'
import { Documento } from '../../correspondencia/documentos/entity'
import { EstadoAccesoDocumento } from '../constant'
import {
  EstadoDocumento,
  EstadoParticipanteDoc,
} from '../../correspondencia/documentos/constant'
import {
  Usuario,
  UsuarioEstado,
} from '../../../core/usuario/entity/usuario.entity'
import { CargoEstado, UsuarioCargoEstado } from '../../admin/cargos/constant'
import { FiltroBandejaCompartidosConmigoDto } from '../dto'
import dayjs from 'dayjs'

@Injectable()
export class AccesoDocumentoRepository extends BaseRepository<AccesoDocumento> {
  constructor(protected dataSource: DataSource) {
    super(dataSource, AccesoDocumento)
  }

  async listarDocumentosCompartidosConmigo(
    filtro: FiltroBandejaCompartidosConmigoDto,
    usuarioAuditoria: string
  ) {
    const {
      cite,
      asunto,
      estadoDocLista,
      clasificacionLista,
      tipoDocumentoLista,
      fechaIni,
      fechaFin,
      compartidoPorLista,
    } = filtro
    const query = this.dataSource
      .getRepository(Documento)
      .createQueryBuilder('documento')
      .innerJoinAndSelect(
        'documento.accesoDocumentoList',
        'accesoDocList',
        `(
          accesoDocList.idUsuario = :idUsuario AND
          accesoDocList.compartidoPorOtroUsuario AND
          accesoDocList.estado = :estadoAccesoDoc          
        )`,
        {
          idUsuario: usuarioAuditoria,
          estadoAccesoDoc: EstadoAccesoDocumento.ACTIVO,
        }
      )
      .innerJoinAndMapOne(
        'accesoDocList.usuarioCreacion',
        Usuario,
        'usuarioCreacionInfo',
        'usuarioCreacionInfo.id = accesoDocList.usuarioCreacion'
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
      .innerJoinAndSelect('documento.plantillaDoc', 'plantillaDoc')
      .select([
        'documento.id',
        'documento.resumen',
        'documento.estado',
        'documento.fechaCreacion',
        'accesoDocList.id',
        'accesoDocList.usuarioCreacion',
        'plantillaDoc.id',
        'plantillaDoc.idPlantilla',
        'plantillaDoc.datosPlantilla',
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
      .where('documento.estado IN (:...estado)', {
        estado: [
          EstadoDocumento.FIRMADO,
          EstadoDocumento.REVISADO,
          EstadoDocumento.ANULADO,
        ],
      })
      .orderBy('documento.fechaModificacion', 'DESC')

    if (cite) {
      query.andWhere(`documento.resumen->'compCite'->>'cite' ILIKE :cite`, {
        cite: `%${cite}%`,
      })
    }

    if (asunto) {
      this.whereUnaccent(
        query,
        "documento.resumen->>'asunto'",
        asunto,
        'asunto'
      )
    }

    if (clasificacionLista) {
      query.andWhere(
        `documento.resumen->>'clasificacion' IN (:...clasificacionLista)`,
        {
          clasificacionLista: clasificacionLista,
        }
      )
    }

    if (tipoDocumentoLista) {
      query.andWhere(`plantillaDoc.idPlantilla IN (:...tipoDocumentoLista)`, {
        tipoDocumentoLista: tipoDocumentoLista,
      })
    }

    if (compartidoPorLista) {
      query.andWhere('usuarioCreacionInfo.id IN (:...usuarioLista)', {
        usuarioLista: compartidoPorLista,
      })
    }

    if (estadoDocLista) {
      query.andWhere('documento.estado IN (:...estadoLista)', {
        estadoLista: estadoDocLista,
      })
    }

    if (fechaIni) {
      const fechaIniFormateada = dayjs(fechaIni).format('YYYY-MM-DD')

      if (fechaFin) {
        const fechaFinFormateada = dayjs(fechaFin).format('YYYY-MM-DD')
        query.andWhere(
          'DATE(documento.fechaCreacion) BETWEEN :fechaIni AND :fechaFin',
          {
            fechaIni: fechaIniFormateada,
            fechaFin: fechaFinFormateada,
          }
        )
      } else {
        query.andWhere('DATE(documento.fechaCreacion) = :fechaIni', {
          fechaIni: fechaIniFormateada,
        })
      }
    }

    return await query.getManyAndCount()
  }

  async buscarDocumento(idDocumento: string) {
    const query = this.dataSource
      .getRepository(Documento)
      .createQueryBuilder('documento')
      .innerJoinAndSelect(
        'documento.participantes',
        'participantes',
        'participantes.idDocumento = documento.id AND participantes.estado = :estadoParticipanteActivo',
        {
          estadoParticipanteActivo: EstadoParticipanteDoc.ACTIVO,
        }
      )
      .innerJoinAndSelect(
        'participantes.paramTipoParticipacionDoc',
        'paramTipoParticipacionDoc'
      )
      .innerJoinAndSelect('participantes.usuario', 'usuario')
      .innerJoinAndSelect(
        'participantes.cargo',
        'cargo',
        'cargo.estado = :estadoCargo',
        { estadoCargo: CargoEstado.ACTIVO }
      )
      .innerJoinAndSelect('usuario.persona', 'persona')
      .select([
        'documento.id',
        'documento.estado',
        'documento.config',
        'documento.resumen',
        'participantes.id',
        'participantes.idUsuario',
        'participantes.tipoParticipacion',
        'paramTipoParticipacionDoc.id',
        'paramTipoParticipacionDoc.codigo',
        'paramTipoParticipacionDoc.nombre',
        'usuario.id',
        'cargo.id',
        'cargo.nombre',
        'persona.id',
        'persona.nombres',
        'persona.genero',
        'persona.fotoPerfil',
        'persona.primerApellido',
        'persona.segundoApellido',
      ])
      .andWhere(`documento.id = :idDocumento`, {
        idDocumento,
      })
      .orderBy('participantes.ordenParticipacion', 'DESC')
    return await query.getOne()
  }

  async buscarUsuariosCompartidos(idDocumento: string) {
    const query = this.dataSource
      .getRepository(Usuario)
      .createQueryBuilder('usuario')
      .innerJoinAndSelect(
        'usuario.accesoDocumentoList',
        'accesoDocumentoList',
        '(accesoDocumentoList.estado = :estadoAccesoDoc AND accesoDocumentoList.idDocumento = :idDocumento)',
        { estadoAccesoDoc: EstadoAccesoDocumento.ACTIVO, idDocumento }
      )
      .innerJoinAndSelect('usuario.persona', 'persona')
      .innerJoinAndMapOne(
        'accesoDocumentoList.usuarioCreacion',
        Usuario,
        'usuarioAudit',
        'usuarioAudit.id = accesoDocumentoList.usuarioCreacion'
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
        'usuarioCargo.tipoAsignacion',
        'cargo.id',
        'cargo.nombre',
        'accesoDocumentoList.id',
        'accesoDocumentoList.fechaExpiracion',
        'accesoDocumentoList.fechaCreacion',
        'persona.id',
        'persona.genero',
        'persona.nombres',
        'persona.primerApellido',
        'persona.segundoApellido',
        'persona.fotoPerfil',
      ])

    return await query.getMany()
  }

  async listarUsuariosParaCompartir(paginacionQueryDto: {
    filtro?: string
    limite: number
    saltar: number
  }) {
    const { filtro, limite, saltar } = paginacionQueryDto
    const query = this.dataSource
      .getRepository(Usuario)
      .createQueryBuilder('usuario')
      .innerJoinAndSelect('usuario.persona', 'persona')
      .innerJoinAndSelect(
        'usuario.usuarioCargo',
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
        'usuario.id',
        'persona.id',
        'persona.genero',
        'persona.nombres',
        'persona.primerApellido',
        'persona.segundoApellido',
        'persona.fotoPerfil',
        'usuarioCargo.id',
        'usuarioCargo.tipoAsignacion',
        'cargo.id',
        'cargo.nombre',
      ])
      .take(limite)
      .skip(saltar)
      .where('usuario.estado = :estado', { estado: UsuarioEstado.ACTIVE })

    if (filtro) {
      this.whereUnaccent(
        query,
        `CONCAT(persona.nombres, ' ', persona.primerApellido, ' ', persona.segundoApellido)`,
        `%${filtro}%`,
        'filtro'
      )
    }

    return await query.getManyAndCount()
  }

  async buscarUsuarioActivo(idUsuario: string) {
    const query = this.dataSource
      .getRepository(Usuario)
      .createQueryBuilder('usuario')
      .innerJoinAndSelect('usuario.persona', 'persona')
      .select([
        'usuario.id',
        'persona.id',
        'persona.genero',
        'persona.nombres',
        'persona.primerApellido',
        'persona.segundoApellido',
      ])
      .where('usuario.id = :idUsuario', { idUsuario })
      .andWhere('usuario.estado = :estado', { estado: UsuarioEstado.ACTIVE })
    return await query.getOne()
  }

  async crearEnLote(
    datos: Array<{
      idDocumento: string
      idUsuario: string | null
      idOrganismo: string | null
      compartidoPorAdmin: boolean
      compartidoPorOtroUsuario: boolean
      porClasificacion: boolean
      porParticiparEnDocumento: boolean
      porParticiparEnHojaruta: boolean
      fechaExpiracion: Date | null
    }>,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosGuardar: AccesoDocumento[] = datos.map((item) => {
      return new AccesoDocumento({
        idDocumento: item.idDocumento,
        idUsuario: item.idUsuario,
        idOrganismo: item.idOrganismo,
        compartidoPorAdmin: item.compartidoPorAdmin,
        compartidoPorOtroUsuario: item.compartidoPorOtroUsuario,
        porClasificacion: item.porClasificacion,
        porParticiparEnDocumento: item.porParticiparEnDocumento,
        porParticiparEnHojaruta: item.porParticiparEnHojaruta,
        fechaExpiracion: item.fechaExpiracion,
        usuarioCreacion: usuarioAuditoria,
      })
    })
    return await this.dbCrearRegistroEnLote(datosGuardar, transaction)
  }

  async cambiarFechaExpiracion(
    idDocumento: string,
    idUsuario: string,
    datos: {
      fechaExpiracion: Date | null
    },
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosGuardar = new AccesoDocumento({
      fechaExpiracion: datos.fechaExpiracion,
      usuarioModificacion: usuarioAuditoria,
    })
    return await this.dbActualizarRegistro(
      { idDocumento: idDocumento, idUsuario: idUsuario },
      datosGuardar,
      transaction
    )
  }

  async eliminar(
    idDocumento: string,
    idUsuario: string | null,
    transaction?: EntityManager
  ) {
    const criterioBusqueda: FindOptionsWhere<AccesoDocumento> = {
      idDocumento,
    }
    if (idUsuario) {
      criterioBusqueda.idUsuario = idUsuario
    }
    return await this.dbEliminarRegistro(criterioBusqueda, transaction)
  }

  async buscarDocumentoCompartido(idDocumento: string, idUsuario: string) {
    const query = this.dataSource
      .getRepository(AccesoDocumento)
      .createQueryBuilder('accesoDocumento')
      .select([
        'accesoDocumento.id',
        'accesoDocumento.estado',
        'accesoDocumento.fechaExpiracion',
      ])
      .where('accesoDocumento.estado = :estado', {
        estado: EstadoAccesoDocumento.ACTIVO,
      })
      .andWhere('accesoDocumento.idDocumento = :idDocumento', { idDocumento })
      .andWhere('accesoDocumento.idUsuario = :idUsuario', { idUsuario })

    return await query.getOne()
  }
}
